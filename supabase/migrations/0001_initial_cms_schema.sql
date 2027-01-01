-- ============================================================================
-- Jesus Youth Pala CMS — Initial Production Schema (3NF Normalized)
-- File: supabase/migrations/0001_initial_cms_schema.sql
-- ============================================================================
-- NOTE ON CLEAN RE-EXECUTION:
--   Section 0 below explicitly drops previously created CMS tables, functions,
--   and enum types in `public` (without touching `auth.users`) before rebuilding
--   the schema cleanly so older runs cannot conflict with or affect this schema.
--   After running this migration, run `supabase/seed.sql` to repopulate data.
--
-- HOW TO APPLY THIS MIGRATION MANUALLY:
--
-- Method 1: Supabase Dashboard (SQL Editor) — Recommended for quick setup
--   1. Open your Supabase project -> SQL Editor -> New query.
--   2. Paste the entire contents of this file and click "Run".
--   3. Next, run `supabase/seed.sql` in the SQL Editor to populate initial data
--      and re-link your Super Admin user in `public.admin_profiles`.
--   4. Create your first Super Admin user in Authentication -> Users -> Add user
--      (with Email + Password, auto-confirm enabled), copy their UUID, and run
--      the bootstrap snippet at the bottom of `supabase/seed.sql`.
--
-- Method 2: Supabase CLI
--   1. Link your project: `npx supabase link --project-ref <your-project-ref>`
--   2. Push migrations:   `npx supabase db push`
--
-- Method 3: Direct psql connection
--   psql "$SUPABASE_DB_URL" -f supabase/migrations/0001_initial_cms_schema.sql
--   psql "$SUPABASE_DB_URL" -f supabase/seed.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 0. CLEAN TEARDOWN OF PREVIOUSLY EXECUTED CMS SCHEMA OBJECTS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS
  public.contact_messages,
  public.audit_logs,
  public.announcements,
  public.activities,
  public.gallery_items,
  public.prayers,
  public.prayer_requests,
  public.rosary_monthly_stats,
  public.rosary_weekly_stats,
  public.prayer_corner_settings,
  public.gatherings,
  public.admin_team_memberships,
  public.admin_profiles,
  public.team_members,
  public.team_groups,
  public.teams,
  public.storage_monthly_ops,
  public.storage_quota_state,
  public.media_assets
CASCADE;

DROP FUNCTION IF EXISTS
  public.get_my_primary_workspace_path(),
  public.can_manage_prayer_modules(TEXT),
  public.has_team_module_access(UUID, TEXT),
  public.can_read_private_prayer_requests(),
  public.is_super_admin(),
  public.is_active_admin(),
  public.increment_rosary_count(INTEGER),
  public.increment_prayer_amen(UUID),
  public.reserve_r2_upload_quota(BIGINT, BIGINT, BIGINT),
  public.record_r2_class_a_op(),
  public.sync_storage_quota_on_media_change(),
  public.sync_team_workspace_path(),
  public.default_team_workspace_path(TEXT),
  public.set_updated_at()
CASCADE;

DROP TYPE IF EXISTS
  public.team_member_tier_enum,
  public.gallery_media_enum,
  public.prayer_format_enum,
  public.prayer_visibility_enum,
  public.gathering_type_enum,
  public.admin_role_enum,
  public.official_ministry_enum,
  public.team_type_enum
CASCADE;

-- ----------------------------------------------------------------------------
-- 1. ENUM TYPES
-- ----------------------------------------------------------------------------
CREATE TYPE public.team_type_enum AS ENUM ('council', 'ministry', 'other');
CREATE TYPE public.official_ministry_enum AS ENUM (
  'campus',
  'teens',
  'kids',
  'parish',
  'family',
  'professionals',
  'nurses_healthcare',
  'mission',
  'fulltimers',
  'music',
  'arts',
  'media',
  'audio_visual',
  'theatre',
  'technology',
  'intercession',
  'pro_life',
  'social_action',
  'outreach_evangelisation',
  'life_situation',
  'finance',
  'publications',
  'formation'
);
CREATE TYPE public.admin_role_enum AS ENUM ('super_admin', 'team_admin');
CREATE TYPE public.gathering_type_enum AS ENUM ('recurring', 'dedicated');
CREATE TYPE public.prayer_visibility_enum AS ENUM ('public', 'private');
CREATE TYPE public.prayer_format_enum AS ENUM ('markdown', 'plain_text', 'gdrive_link');
CREATE TYPE public.material_format_enum AS ENUM ('markdown', 'plain_text', 'gdrive_link', 'file_upload');
CREATE TYPE public.gallery_media_enum AS ENUM ('photo', 'video');
CREATE TYPE public.team_member_tier_enum AS ENUM (
  'leader',
  'coordinator',
  'assistant_coordinator',
  'core_team_coordinator',
  'core_team_asst_coordinator',
  'core_member',
  'responsible',
  'elder',
  'chaplain',
  'animator',
  'member'
);

-- ----------------------------------------------------------------------------
-- 2. UTILITY TRIGGER FUNCTION FOR updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. MEDIA ASSETS & CLOUDFLARE R2 QUOTA TABLES (O(1) Tracking, Zero R2 LIST)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  r2_key TEXT NOT NULL UNIQUE,
  public_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 20971520),
  width INTEGER,
  height INTEGER,
  alt_text TEXT NOT NULL DEFAULT '',
  module TEXT NOT NULL CHECK (module IN ('teams', 'activities', 'gallery', 'general')),
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_media_assets_created_at ON public.media_assets (created_at ASC);
CREATE INDEX IF NOT EXISTS idx_media_assets_module ON public.media_assets (module, created_at DESC);

-- Singleton storage quota summary row (id = 1)
CREATE TABLE IF NOT EXISTS public.storage_quota_state (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  total_bytes BIGINT NOT NULL DEFAULT 0 CHECK (total_bytes >= 0),
  total_objects INTEGER NOT NULL DEFAULT 0 CHECK (total_objects >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

INSERT INTO public.storage_quota_state (id, total_bytes, total_objects)
VALUES (1, 0, 0)
ON CONFLICT (id) DO NOTHING;

-- Monthly Class A operations tracker (writes/deletes/uploads)
CREATE TABLE IF NOT EXISTS public.storage_monthly_ops (
  year_month TEXT PRIMARY KEY,
  class_a_ops BIGINT NOT NULL DEFAULT 0 CHECK (class_a_ops >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Keep storage_quota_state automatically synchronized on media_assets INSERT/DELETE
CREATE OR REPLACE FUNCTION public.sync_storage_quota_on_media_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.storage_quota_state
    SET total_bytes = total_bytes + NEW.size_bytes,
        total_objects = total_objects + 1,
        updated_at = timezone('utc', now())
    WHERE id = 1;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.storage_quota_state
    SET total_bytes = GREATEST(0, total_bytes - OLD.size_bytes),
        total_objects = GREATEST(0, total_objects - 1),
        updated_at = timezone('utc', now())
    WHERE id = 1;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_media_assets_quota ON public.media_assets;
CREATE TRIGGER trg_media_assets_quota
AFTER INSERT OR DELETE ON public.media_assets
FOR EACH ROW EXECUTE FUNCTION public.sync_storage_quota_on_media_change();

-- Atomic pre-upload quota reservation RPC (prevents concurrent race past 8GB cap)
CREATE OR REPLACE FUNCTION public.reserve_r2_upload_quota(
  p_size_bytes BIGINT,
  p_max_bytes BIGINT DEFAULT 8000000000,
  p_max_class_a_ops BIGINT DEFAULT 750000
)
RETURNS TABLE (
  allowed BOOLEAN,
  current_bytes BIGINT,
  current_ops BIGINT,
  reason TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_month TEXT := to_char(timezone('utc', now()), 'YYYY-MM');
  v_bytes BIGINT;
  v_ops BIGINT;
BEGIN
  IF p_size_bytes IS NULL OR p_size_bytes <= 0 THEN
    RETURN QUERY SELECT false, 0::BIGINT, 0::BIGINT, 'Invalid file size.'::TEXT;
    RETURN;
  END IF;

  -- Lock singleton row to serialize concurrent quota checks
  SELECT total_bytes INTO v_bytes
  FROM public.storage_quota_state
  WHERE id = 1
  FOR UPDATE;

  INSERT INTO public.storage_monthly_ops (year_month, class_a_ops)
  VALUES (v_month, 0)
  ON CONFLICT (year_month) DO NOTHING;

  SELECT class_a_ops INTO v_ops
  FROM public.storage_monthly_ops
  WHERE year_month = v_month
  FOR UPDATE;

  IF (v_bytes + p_size_bytes) > p_max_bytes THEN
    RETURN QUERY SELECT
      false,
      v_bytes,
      v_ops,
      'Storage limit reached (8 GB cap). Delete older photos from Storage before uploading new ones.'::TEXT;
    RETURN;
  END IF;

  IF (v_ops + 1) > p_max_class_a_ops THEN
    RETURN QUERY SELECT
      false,
      v_bytes,
      v_ops,
      'Monthly storage operation safety cap reached. Try again next month or contact Council Super Admin.'::TEXT;
    RETURN;
  END IF;

  UPDATE public.storage_monthly_ops
  SET class_a_ops = class_a_ops + 1,
      updated_at = timezone('utc', now())
  WHERE year_month = v_month;

  RETURN QUERY SELECT true, v_bytes, v_ops + 1, 'OK'::TEXT;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_r2_class_a_op()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_month TEXT := to_char(timezone('utc', now()), 'YYYY-MM');
BEGIN
  INSERT INTO public.storage_monthly_ops (year_month, class_a_ops)
  VALUES (v_month, 1)
  ON CONFLICT (year_month) DO UPDATE
  SET class_a_ops = public.storage_monthly_ops.class_a_ops + 1,
      updated_at = timezone('utc', now());
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. TEAMS (Normalized TeamList)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.default_team_workspace_path(p_slug TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_slug
    WHEN 'zonal-council' THEN '/council'
    WHEN 'campus-team' THEN '/campus'
    WHEN 'intercession-team' THEN '/intercession'
    WHEN 'mission-team' THEN '/mission'
    WHEN 'music-team' THEN '/music'
    WHEN 'parish-team' THEN '/parish'
    WHEN 'teens-team' THEN '/teens'
    ELSE '/portal/' || p_slug
  END;
$$;

CREATE TABLE public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  workspace_path TEXT,
  name TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order > 0),
  team_type public.team_type_enum NOT NULL DEFAULT 'ministry',
  official_ministry public.official_ministry_enum,
  custom_type_label TEXT,
  description TEXT NOT NULL,
  coordinator_name TEXT NOT NULL,
  coordinator_phone TEXT CHECK (
    coordinator_phone IS NULL
    OR (
      char_length(coordinator_phone) BETWEEN 7 AND 20
      AND coordinator_phone ~ '^\+?[0-9][0-9\s\-()]{5,18}[0-9]$'
    )
  ),
  coordinator_image_id UUID REFERENCES public.media_assets(id) ON DELETE SET NULL,
  tint_class TEXT NOT NULL DEFAULT 'glass-tint-1',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT chk_team_official_ministry CHECK (
    (team_type <> 'ministry') OR (official_ministry IS NOT NULL)
  ),
  CONSTRAINT chk_team_non_ministry_clear CHECK (
    (team_type = 'ministry') OR (official_ministry IS NULL)
  ),
  CONSTRAINT chk_team_other_type CHECK (
    (team_type <> 'other') OR (char_length(trim(coalesce(custom_type_label, ''))) > 0)
  )
);

CREATE OR REPLACE FUNCTION public.sync_team_workspace_path()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.workspace_path IS NULL OR btrim(NEW.workspace_path) = '' THEN
    NEW.workspace_path = public.default_team_workspace_path(NEW.slug);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_teams_workspace_path
BEFORE INSERT OR UPDATE ON public.teams
FOR EACH ROW EXECUTE FUNCTION public.sync_team_workspace_path();

CREATE INDEX idx_teams_active_order ON public.teams (is_active, display_order);
CREATE INDEX idx_teams_workspace_path ON public.teams (workspace_path);
CREATE INDEX idx_teams_official_ministry ON public.teams (official_ministry);

CREATE TRIGGER trg_teams_updated_at
BEFORE UPDATE ON public.teams
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Sub-teams / Groups inside a parent team (e.g. Campus Team colleges/units)
-- Note: Schedules & venues live in `public.gatherings` (Gathering Calendar).
CREATE TABLE public.team_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order > 0),
  name TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT 'Pala',
  members_count INTEGER NOT NULL DEFAULT 0 CHECK (members_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (team_id, name),
  UNIQUE (id, team_id)
);

CREATE INDEX idx_team_groups_team_order
  ON public.team_groups (team_id, is_active, display_order);

CREATE TRIGGER trg_team_groups_updated_at
BEFORE UPDATE ON public.team_groups
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Parent team members & group/sub-team members (same fields for both)
CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  group_id UUID,
  member_tier public.team_member_tier_enum NOT NULL DEFAULT 'member',
  role_label TEXT NOT NULL DEFAULT 'Member',
  full_name TEXT NOT NULL,
  initials TEXT NOT NULL DEFAULT '',
  phone_display TEXT,
  photo_asset_id UUID REFERENCES public.media_assets(id) ON DELETE SET NULL,
  note TEXT,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order > 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT fk_team_members_group_same_team
    FOREIGN KEY (group_id, team_id)
    REFERENCES public.team_groups(id, team_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_team_members_team_group
  ON public.team_members (team_id, group_id, is_active, display_order);

DROP TRIGGER IF EXISTS trg_team_members_updated_at ON public.team_members;
CREATE TRIGGER trg_team_members_updated_at
BEFORE UPDATE ON public.team_members
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. ADMIN PROFILES & TEAM PERMISSIONS (Two-Tier RBAC)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role public.admin_role_enum NOT NULL DEFAULT 'team_admin',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_admin_profiles_role_active ON public.admin_profiles (role, is_active);

DROP TRIGGER IF EXISTS trg_admin_profiles_updated_at ON public.admin_profiles;
CREATE TRIGGER trg_admin_profiles_updated_at
BEFORE UPDATE ON public.admin_profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.admin_team_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.admin_profiles(user_id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  -- 1. Announcements / Notices & Activities (Read-only or Read + Create)
  can_read_announcements BOOLEAN NOT NULL DEFAULT true,
  can_create_announcements BOOLEAN NOT NULL DEFAULT false,
  can_read_activities BOOLEAN NOT NULL DEFAULT true,
  can_create_activities BOOLEAN NOT NULL DEFAULT false,
  -- 2. Private Prayer Requests (Read + Pray counter) & Prayer Management
  can_read_private_prayer_requests BOOLEAN NOT NULL DEFAULT false,
  can_manage_prayer_corner BOOLEAN NOT NULL DEFAULT false,
  can_manage_prayers BOOLEAN NOT NULL DEFAULT false,
  -- 3. Team Members & Groups / Sub-Teams (e.g. Campus Team colleges & members)
  can_manage_team_members BOOLEAN NOT NULL DEFAULT false,
  can_manage_team_groups BOOLEAN NOT NULL DEFAULT false,
  -- 4. Gallery (Images, Videos, or Both)
  can_manage_gallery_images BOOLEAN NOT NULL DEFAULT false,
  can_manage_gallery_videos BOOLEAN NOT NULL DEFAULT false,
  -- 5. Gathering Calendar (Scoped strictly to assigned team_id; Council manages all)
  can_manage_calendar BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, team_id)
);

CREATE INDEX IF NOT EXISTS idx_admin_memberships_user ON public.admin_team_memberships (user_id);
CREATE INDEX IF NOT EXISTS idx_admin_memberships_team ON public.admin_team_memberships (team_id);

DROP TRIGGER IF EXISTS trg_admin_memberships_updated_at ON public.admin_team_memberships;
CREATE TRIGGER trg_admin_memberships_updated_at
BEFORE UPDATE ON public.admin_team_memberships
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Core RBAC helper functions (defined before Section 7 & Section 12 references)
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles ap
    WHERE ap.user_id = auth.uid()
      AND ap.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles ap
    WHERE ap.user_id = auth.uid()
      AND ap.is_active = true
      AND ap.role = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.can_read_private_prayer_requests()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.admin_profiles ap
      JOIN public.admin_team_memberships atm ON atm.user_id = ap.user_id
      WHERE ap.user_id = auth.uid()
        AND ap.is_active = true
        AND (
          atm.can_read_private_prayer_requests = true
          OR atm.can_manage_prayer_corner = true
        )
    );
$$;

CREATE OR REPLACE FUNCTION public.has_team_module_access(
  p_team_id UUID,
  p_module TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.admin_profiles ap
      JOIN public.admin_team_memberships atm ON atm.user_id = ap.user_id
      WHERE ap.user_id = auth.uid()
        AND ap.is_active = true
        AND atm.team_id = p_team_id
        AND (
          (p_module = 'calendar' AND atm.can_manage_calendar)
          OR (p_module = 'activities_read' AND (atm.can_read_activities OR atm.can_create_activities))
          OR (p_module = 'activities_create' AND atm.can_create_activities)
          OR (p_module = 'announcements_read' AND (atm.can_read_announcements OR atm.can_create_announcements))
          OR (p_module = 'announcements_create' AND atm.can_create_announcements)
          OR (p_module = 'gallery_images' AND atm.can_manage_gallery_images)
          OR (p_module = 'gallery_videos' AND atm.can_manage_gallery_videos)
          OR (p_module = 'team_members' AND atm.can_manage_team_members)
          OR (p_module = 'team_groups' AND atm.can_manage_team_groups)
          OR (p_module = 'prayers' AND atm.can_manage_prayers)
          OR (p_module = 'prayer_corner' AND atm.can_manage_prayer_corner)
        )
    );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_prayer_modules(p_module TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.admin_profiles ap
      JOIN public.admin_team_memberships atm ON atm.user_id = ap.user_id
      JOIN public.teams t ON t.id = atm.team_id
      WHERE ap.user_id = auth.uid()
        AND ap.is_active = true
        AND t.slug = 'intercession-team'
        AND (
          (p_module = 'prayers' AND atm.can_manage_prayers)
          OR (p_module = 'prayer_corner' AND atm.can_manage_prayer_corner)
        )
    );
$$;

-- Returns the primary divided admin workspace route for the signed-in user
CREATE OR REPLACE FUNCTION public.get_my_primary_workspace_path()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    CASE
      WHEN public.is_super_admin() THEN '/council'
      ELSE (
        SELECT COALESCE(t.workspace_path, public.default_team_workspace_path(t.slug))
        FROM public.admin_profiles ap
        JOIN public.admin_team_memberships atm ON atm.user_id = ap.user_id
        JOIN public.teams t ON t.id = atm.team_id
        WHERE ap.user_id = auth.uid()
          AND ap.is_active = true
        ORDER BY t.display_order ASC
        LIMIT 1
      )
    END,
    '/pending-access'
  );
$$;

-- ----------------------------------------------------------------------------
-- 6. GATHERING CALENDAR (Recurring & Dedicated)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gatherings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  recurrence_type public.gathering_type_enum NOT NULL DEFAULT 'recurring',
  -- 0 = Monday, 1 = Tuesday, ..., 6 = Sunday (matches CalendarDayTemplate.dayOffset)
  day_of_week SMALLINT,
  specific_date DATE,
  from_time TIME NOT NULL,
  to_time TIME NOT NULL,
  location_name TEXT NOT NULL,
  directions_query TEXT,
  team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  group_id UUID REFERENCES public.team_groups(id) ON DELETE SET NULL,
  conducted_by TEXT NOT NULL,
  contact_person_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  special_note TEXT,
  cancelled_note TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT chk_gathering_schedule CHECK (
    (recurrence_type = 'recurring' AND day_of_week BETWEEN 0 AND 6 AND specific_date IS NULL)
    OR
    (recurrence_type = 'dedicated' AND specific_date IS NOT NULL)
  ),
  CONSTRAINT chk_gathering_times CHECK (to_time > from_time)
);

CREATE INDEX IF NOT EXISTS idx_gatherings_recurring
  ON public.gatherings (is_published, recurrence_type, day_of_week, from_time);
CREATE INDEX IF NOT EXISTS idx_gatherings_dedicated
  ON public.gatherings (is_published, specific_date, from_time)
  WHERE recurrence_type = 'dedicated';
CREATE INDEX IF NOT EXISTS idx_gatherings_team ON public.gatherings (team_id);

DROP TRIGGER IF EXISTS trg_gatherings_updated_at ON public.gatherings;
CREATE TRIGGER trg_gatherings_updated_at
BEFORE UPDATE ON public.gatherings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. PRAYER CORNER (Settings + Public/Private Intentions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.prayer_corner_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  rosary_counter_enabled BOOLEAN NOT NULL DEFAULT true,
  rosary_global_count BIGINT NOT NULL DEFAULT 12480 CHECK (rosary_global_count >= 0),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

INSERT INTO public.prayer_corner_settings (id, rosary_counter_enabled, rosary_global_count)
VALUES (1, true, 12480)
ON CONFLICT (id) DO NOTHING;

-- Weekly & Monthly Rosary Counters (IST / Asia/Kolkata boundaries; ISO week starts Monday)
CREATE TABLE IF NOT EXISTS public.rosary_weekly_stats (
  stat_week DATE PRIMARY KEY,
  hail_mary_count BIGINT NOT NULL DEFAULT 0 CHECK (hail_mary_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.rosary_monthly_stats (
  stat_month DATE PRIMARY KEY,
  hail_mary_count BIGINT NOT NULL DEFAULT 0 CHECK (hail_mary_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_rosary_weekly_stats_week
  ON public.rosary_weekly_stats (stat_week DESC);
CREATE INDEX IF NOT EXISTS idx_rosary_monthly_stats_month
  ON public.rosary_monthly_stats (stat_month DESC);

CREATE TABLE IF NOT EXISTS public.prayer_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name TEXT NOT NULL DEFAULT 'Anonymous',
  request_text TEXT NOT NULL CHECK (char_length(trim(request_text)) BETWEEN 3 AND 1000),
  visibility public.prayer_visibility_enum NOT NULL DEFAULT 'public',
  is_approved BOOLEAN NOT NULL DEFAULT true,
  prayed_count INTEGER NOT NULL DEFAULT 1 CHECK (prayed_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_prayer_requests_public
  ON public.prayer_requests (visibility, is_approved, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prayer_requests_admin
  ON public.prayer_requests (created_at DESC);

CREATE OR REPLACE FUNCTION public.increment_prayer_amen(p_request_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_count INTEGER;
BEGIN
  UPDATE public.prayer_requests
  SET prayed_count = prayed_count + 1
  WHERE id = p_request_id
    AND (
      (visibility = 'public' AND is_approved = true)
      OR (visibility = 'private' AND public.can_read_private_prayer_requests())
    )
  RETURNING prayed_count INTO v_new_count;

  RETURN coalesce(v_new_count, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_rosary_count(p_delta INTEGER DEFAULT 1)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_total BIGINT;
  v_week DATE := date_trunc('week', timezone('Asia/Kolkata', now()))::DATE;
  v_month DATE := date_trunc('month', timezone('Asia/Kolkata', now()))::DATE;
BEGIN
  IF p_delta IS NULL OR p_delta < 1 OR p_delta > 10 THEN
    RAISE EXCEPTION 'Invalid increment delta';
  END IF;

  UPDATE public.prayer_corner_settings
  SET rosary_global_count = rosary_global_count + p_delta,
      updated_at = timezone('utc', now())
  WHERE id = 1
    AND rosary_counter_enabled = true
  RETURNING rosary_global_count INTO v_new_total;

  IF v_new_total IS NOT NULL THEN
    INSERT INTO public.rosary_weekly_stats (stat_week, hail_mary_count, updated_at)
    VALUES (v_week, p_delta, timezone('utc', now()))
    ON CONFLICT (stat_week)
    DO UPDATE SET
      hail_mary_count = public.rosary_weekly_stats.hail_mary_count + p_delta,
      updated_at = timezone('utc', now());

    INSERT INTO public.rosary_monthly_stats (stat_month, hail_mary_count, updated_at)
    VALUES (v_month, p_delta, timezone('utc', now()))
    ON CONFLICT (stat_month)
    DO UPDATE SET
      hail_mary_count = public.rosary_monthly_stats.hail_mary_count + p_delta,
      updated_at = timezone('utc', now());
  END IF;

  RETURN coalesce(v_new_total, 0);
END;
$$;

-- ----------------------------------------------------------------------------
-- 8. PRAYERS (Markdown + Normal Plain Text + Optional Google Drive Link)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.prayers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order > 0),
  prayer_name TEXT NOT NULL,
  content_format public.prayer_format_enum NOT NULL DEFAULT 'markdown',
  prayer_content TEXT,
  gdrive_url TEXT,
  excerpt TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT chk_prayer_content_source CHECK (
    (content_format IN ('markdown', 'plain_text') AND char_length(trim(coalesce(prayer_content, ''))) > 0)
    OR
    (content_format = 'gdrive_link' AND char_length(trim(coalesce(gdrive_url, ''))) > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_prayers_published_order ON public.prayers (is_published, display_order);

DROP TRIGGER IF EXISTS trg_prayers_updated_at ON public.prayers;
CREATE TRIGGER trg_prayers_updated_at
BEFORE UPDATE ON public.prayers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8B. MATERIALS (Markdown + Plain Text + Google Drive Link + Image/PDF Upload)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order > 0),
  title TEXT NOT NULL,
  content_format public.material_format_enum NOT NULL DEFAULT 'markdown',
  content TEXT,
  gdrive_url TEXT,
  file_asset_id UUID REFERENCES public.media_assets(id) ON DELETE SET NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT chk_material_content_source CHECK (
    (content_format IN ('markdown', 'plain_text') AND char_length(trim(coalesce(content, ''))) > 0)
    OR
    (content_format = 'gdrive_link' AND char_length(trim(coalesce(gdrive_url, ''))) > 0)
    OR
    (content_format = 'file_upload' AND file_asset_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_materials_published_order ON public.materials (is_published, display_order);

DROP TRIGGER IF EXISTS trg_materials_updated_at ON public.materials;
CREATE TRIGGER trg_materials_updated_at
BEFORE UPDATE ON public.materials
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. GALLERY & VIDEO MANAGEMENT (Photo via R2 | Video via Instagram Link)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  media_type public.gallery_media_enum NOT NULL,
  title TEXT NOT NULL,
  caption TEXT,
  alt_text TEXT NOT NULL DEFAULT '',
  media_asset_id UUID REFERENCES public.media_assets(id) ON DELETE CASCADE,
  external_folder_url TEXT,
  instagram_video_url TEXT,
  team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  captured_date DATE NOT NULL DEFAULT CURRENT_DATE,
  display_order INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT chk_gallery_payload CHECK (
    (media_type = 'photo' AND (media_asset_id IS NOT NULL OR char_length(trim(coalesce(external_folder_url, ''))) > 0))
    OR
    (media_type = 'video' AND char_length(trim(coalesce(instagram_video_url, ''))) > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_gallery_published_feed
  ON public.gallery_items (is_published, media_type, display_order ASC, captured_date DESC);

DROP TRIGGER IF EXISTS trg_gallery_items_updated_at ON public.gallery_items;
CREATE TRIGGER trg_gallery_items_updated_at
BEFORE UPDATE ON public.gallery_items
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. ACTIVITIES & ANNOUNCEMENTS (Stitch Landing Page Section 05)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  activity_date DATE NOT NULL,
  cover_image_id UUID REFERENCES public.media_assets(id) ON DELETE SET NULL,
  -- Optional fallback path (e.g., /images/carol-night.jpg for seeded entries before R2 upload)
  fallback_image_url TEXT,
  image_alt TEXT NOT NULL,
  summary TEXT NOT NULL,
  description TEXT NOT NULL,
  team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order > 0),
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_activities_published_date
  ON public.activities (is_published, activity_date DESC);

DROP TRIGGER IF EXISTS trg_activities_updated_at ON public.activities;
CREATE TRIGGER trg_activities_updated_at
BEFORE UPDATE ON public.activities
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  announced_date DATE NOT NULL,
  description TEXT NOT NULL,
  is_new BOOLEAN NOT NULL DEFAULT true,
  is_published BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order > 0),
  team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_announcements_published_date
  ON public.announcements (is_published, announced_date DESC);

DROP TRIGGER IF EXISTS trg_announcements_updated_at ON public.announcements;
CREATE TRIGGER trg_announcements_updated_at
BEFORE UPDATE ON public.announcements
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 11. AUDIT LOGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);

-- ----------------------------------------------------------------------------
-- 12. ROW LEVEL SECURITY POLICIES
-- ----------------------------------------------------------------------------

-- Enable RLS on every table
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_quota_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_monthly_ops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_team_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gatherings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prayer_corner_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rosary_weekly_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rosary_monthly_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prayer_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prayers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public Read Policies
DROP POLICY IF EXISTS "Public read active teams" ON public.teams;
CREATE POLICY "Public read active teams" ON public.teams
  FOR SELECT USING (is_active = true OR public.is_active_admin());

DROP POLICY IF EXISTS "Public read active team groups" ON public.team_groups;
CREATE POLICY "Public read active team groups" ON public.team_groups
  FOR SELECT USING (is_active = true OR public.has_team_module_access(team_id, 'team_groups'));

DROP POLICY IF EXISTS "Public read active team members" ON public.team_members;
CREATE POLICY "Public read active team members" ON public.team_members
  FOR SELECT USING (is_active = true OR public.has_team_module_access(team_id, 'team_members'));

DROP POLICY IF EXISTS "Public read published gatherings" ON public.gatherings;
CREATE POLICY "Public read published gatherings" ON public.gatherings
  FOR SELECT USING (is_published = true OR public.is_active_admin());

DROP POLICY IF EXISTS "Public read prayer corner settings" ON public.prayer_corner_settings;
CREATE POLICY "Public read prayer corner settings" ON public.prayer_corner_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read rosary weekly stats" ON public.rosary_weekly_stats;
CREATE POLICY "Public read rosary weekly stats" ON public.rosary_weekly_stats
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read rosary monthly stats" ON public.rosary_monthly_stats;
CREATE POLICY "Public read rosary monthly stats" ON public.rosary_monthly_stats
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public or permitted admins read prayer requests" ON public.prayer_requests;
CREATE POLICY "Public or permitted admins read prayer requests" ON public.prayer_requests
  FOR SELECT USING (
    (visibility = 'public' AND is_approved = true)
    OR public.can_read_private_prayer_requests()
  );

DROP POLICY IF EXISTS "Public submit prayer requests" ON public.prayer_requests;
CREATE POLICY "Public submit prayer requests" ON public.prayer_requests
  FOR INSERT WITH CHECK (
    char_length(trim(request_text)) BETWEEN 3 AND 1000
    AND prayed_count = 1
  );

DROP POLICY IF EXISTS "Public read published prayers" ON public.prayers;
CREATE POLICY "Public read published prayers" ON public.prayers
  FOR SELECT USING (is_published = true OR public.can_manage_prayer_modules('prayers'));

DROP POLICY IF EXISTS "Public read published materials" ON public.materials;
CREATE POLICY "Public read published materials" ON public.materials
  FOR SELECT USING (is_published = true OR public.can_manage_prayer_modules('prayers'));

DROP POLICY IF EXISTS "Public read published gallery" ON public.gallery_items;
CREATE POLICY "Public read published gallery" ON public.gallery_items
  FOR SELECT USING (is_published = true OR public.is_active_admin());

DROP POLICY IF EXISTS "Public or permitted admins read activities" ON public.activities;
CREATE POLICY "Public or permitted admins read activities" ON public.activities
  FOR SELECT USING (
    is_published = true
    OR public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'activities_read'))
  );

DROP POLICY IF EXISTS "Public or permitted admins read announcements" ON public.announcements;
CREATE POLICY "Public or permitted admins read announcements" ON public.announcements
  FOR SELECT USING (
    is_published = true
    OR public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'announcements_read'))
  );

DROP POLICY IF EXISTS "Public read media assets" ON public.media_assets;
CREATE POLICY "Public read media assets" ON public.media_assets
  FOR SELECT USING (true);

-- Admin Profiles & Memberships (Users read self; Super Admins manage all)
DROP POLICY IF EXISTS "Admins read own profile or super reads all" ON public.admin_profiles;
CREATE POLICY "Admins read own profile or super reads all" ON public.admin_profiles
  FOR SELECT USING (user_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "Super admins manage admin profiles" ON public.admin_profiles;
CREATE POLICY "Super admins manage admin profiles" ON public.admin_profiles
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Admins read own memberships or super reads all" ON public.admin_team_memberships;
CREATE POLICY "Admins read own memberships or super reads all" ON public.admin_team_memberships
  FOR SELECT USING (user_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "Super admins manage team memberships" ON public.admin_team_memberships;
CREATE POLICY "Super admins manage team memberships" ON public.admin_team_memberships
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Storage Quota & Media Assets
DROP POLICY IF EXISTS "Active admins read quota state" ON public.storage_quota_state;
CREATE POLICY "Active admins read quota state" ON public.storage_quota_state
  FOR SELECT USING (public.is_active_admin());

DROP POLICY IF EXISTS "Active admins read monthly ops" ON public.storage_monthly_ops;
CREATE POLICY "Active admins read monthly ops" ON public.storage_monthly_ops
  FOR SELECT USING (public.is_active_admin());

DROP POLICY IF EXISTS "Active admins insert media assets" ON public.media_assets;
CREATE POLICY "Active admins insert media assets" ON public.media_assets
  FOR INSERT WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Super admins or uploader delete media assets" ON public.media_assets;
CREATE POLICY "Super admins or uploader delete media assets" ON public.media_assets
  FOR DELETE USING (public.is_super_admin() OR (public.is_active_admin() AND uploaded_by = auth.uid()));

-- Teams, Groups & Members CRUD
DROP POLICY IF EXISTS "Super admins manage teams" ON public.teams;
CREATE POLICY "Super admins manage teams" ON public.teams
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Scoped admins manage team groups" ON public.team_groups;
CREATE POLICY "Scoped admins manage team groups" ON public.team_groups
  FOR ALL
  USING (public.is_super_admin() OR public.has_team_module_access(team_id, 'team_groups'))
  WITH CHECK (public.is_super_admin() OR public.has_team_module_access(team_id, 'team_groups'));

DROP POLICY IF EXISTS "Scoped admins manage team members" ON public.team_members;
CREATE POLICY "Scoped admins manage team members" ON public.team_members
  FOR ALL
  USING (
    public.is_super_admin()
    OR (group_id IS NULL AND public.has_team_module_access(team_id, 'team_members'))
    OR (group_id IS NOT NULL AND (
      public.has_team_module_access(team_id, 'team_members')
      OR public.has_team_module_access(team_id, 'team_groups')
    ))
  )
  WITH CHECK (
    public.is_super_admin()
    OR (group_id IS NULL AND public.has_team_module_access(team_id, 'team_members'))
    OR (group_id IS NOT NULL AND (
      public.has_team_module_access(team_id, 'team_members')
      OR public.has_team_module_access(team_id, 'team_groups')
    ))
  );

-- Gatherings CRUD (Council manages all; each ministry strictly scoped to its own team_id)
DROP POLICY IF EXISTS "Scoped admins manage gatherings" ON public.gatherings;
CREATE POLICY "Scoped admins manage gatherings" ON public.gatherings
  FOR ALL
  USING (
    public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'calendar'))
  )
  WITH CHECK (
    public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'calendar'))
  );

-- Prayer Corner & Prayers CRUD (Council Super Admin + Intercession Team only)
DROP POLICY IF EXISTS "Council and Intercession manage prayer settings" ON public.prayer_corner_settings;
CREATE POLICY "Council and Intercession manage prayer settings" ON public.prayer_corner_settings
  FOR UPDATE
  USING (public.can_manage_prayer_modules('prayer_corner'))
  WITH CHECK (public.can_manage_prayer_modules('prayer_corner'));

DROP POLICY IF EXISTS "Council and Intercession manage prayer requests" ON public.prayer_requests;
CREATE POLICY "Council and Intercession manage prayer requests" ON public.prayer_requests
  FOR UPDATE
  USING (public.can_manage_prayer_modules('prayer_corner'))
  WITH CHECK (public.can_manage_prayer_modules('prayer_corner'));

DROP POLICY IF EXISTS "Council and Intercession delete prayer requests" ON public.prayer_requests;
CREATE POLICY "Council and Intercession delete prayer requests" ON public.prayer_requests
  FOR DELETE
  USING (public.can_manage_prayer_modules('prayer_corner'));

DROP POLICY IF EXISTS "Council and Intercession manage prayers" ON public.prayers;
CREATE POLICY "Council and Intercession manage prayers" ON public.prayers
  FOR ALL
  USING (public.can_manage_prayer_modules('prayers'))
  WITH CHECK (public.can_manage_prayer_modules('prayers'));

DROP POLICY IF EXISTS "Council and Intercession manage materials" ON public.materials;
CREATE POLICY "Council and Intercession manage materials" ON public.materials
  FOR ALL
  USING (public.can_manage_prayer_modules('prayers'))
  WITH CHECK (public.can_manage_prayer_modules('prayers'));

-- Gallery CRUD (Images, Videos, or Both)
DROP POLICY IF EXISTS "Scoped admins insert gallery" ON public.gallery_items;
CREATE POLICY "Scoped admins insert gallery" ON public.gallery_items
  FOR INSERT
  WITH CHECK (
    public.is_super_admin()
    OR (
      team_id IS NOT NULL
      AND (
        (media_type = 'photo' AND public.has_team_module_access(team_id, 'gallery_images'))
        OR (media_type = 'video' AND public.has_team_module_access(team_id, 'gallery_videos'))
      )
    )
  );

DROP POLICY IF EXISTS "Scoped admins update gallery" ON public.gallery_items;
CREATE POLICY "Scoped admins update gallery" ON public.gallery_items
  FOR UPDATE
  USING (
    public.is_super_admin()
    OR (
      team_id IS NOT NULL
      AND (
        (media_type = 'photo' AND public.has_team_module_access(team_id, 'gallery_images'))
        OR (media_type = 'video' AND public.has_team_module_access(team_id, 'gallery_videos'))
      )
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR (
      team_id IS NOT NULL
      AND (
        (media_type = 'photo' AND public.has_team_module_access(team_id, 'gallery_images'))
        OR (media_type = 'video' AND public.has_team_module_access(team_id, 'gallery_videos'))
      )
    )
  );

DROP POLICY IF EXISTS "Scoped admins delete gallery" ON public.gallery_items;
CREATE POLICY "Scoped admins delete gallery" ON public.gallery_items
  FOR DELETE
  USING (
    public.is_super_admin()
    OR (
      team_id IS NOT NULL
      AND (
        (media_type = 'photo' AND public.has_team_module_access(team_id, 'gallery_images'))
        OR (media_type = 'video' AND public.has_team_module_access(team_id, 'gallery_videos'))
      )
    )
  );

-- Activities & Announcements Write Policies (Read-only admins cannot insert/update/delete)
DROP POLICY IF EXISTS "Scoped admins insert activities" ON public.activities;
CREATE POLICY "Scoped admins insert activities" ON public.activities
  FOR INSERT
  WITH CHECK (
    public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'activities_create'))
  );

DROP POLICY IF EXISTS "Scoped admins update activities" ON public.activities;
CREATE POLICY "Scoped admins update activities" ON public.activities
  FOR UPDATE
  USING (
    public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'activities_create'))
  )
  WITH CHECK (
    public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'activities_create'))
  );

DROP POLICY IF EXISTS "Scoped admins delete activities" ON public.activities;
CREATE POLICY "Scoped admins delete activities" ON public.activities
  FOR DELETE
  USING (
    public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'activities_create'))
  );

DROP POLICY IF EXISTS "Scoped admins insert announcements" ON public.announcements;
CREATE POLICY "Scoped admins insert announcements" ON public.announcements
  FOR INSERT
  WITH CHECK (
    public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'announcements_create'))
  );

DROP POLICY IF EXISTS "Scoped admins update announcements" ON public.announcements;
CREATE POLICY "Scoped admins update announcements" ON public.announcements
  FOR UPDATE
  USING (
    public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'announcements_create'))
  )
  WITH CHECK (
    public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'announcements_create'))
  );

DROP POLICY IF EXISTS "Scoped admins delete announcements" ON public.announcements;
CREATE POLICY "Scoped admins delete announcements" ON public.announcements
  FOR DELETE
  USING (
    public.is_super_admin()
    OR (team_id IS NOT NULL AND public.has_team_module_access(team_id, 'announcements_create'))
  );

-- Audit Logs
DROP POLICY IF EXISTS "Super admins read audit logs" ON public.audit_logs;
CREATE POLICY "Super admins read audit logs" ON public.audit_logs
  FOR SELECT USING (public.is_super_admin());

DROP POLICY IF EXISTS "Active admins insert audit logs" ON public.audit_logs;
CREATE POLICY "Active admins insert audit logs" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_active_admin());

-- ----------------------------------------------------------------------------
-- 12B. CONTACT MESSAGES (Public submit; Council Super Admin read/manage)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
  email TEXT NOT NULL CHECK (char_length(trim(email)) BETWEEN 3 AND 180),
  phone TEXT NOT NULL CHECK (char_length(trim(phone)) BETWEEN 7 AND 24),
  enquiry_type TEXT NOT NULL CHECK (
    enquiry_type IN (
      'About Jesus Youth',
      'Programes & Gatherings',
      'Spritual Guide',
      'Vocation & Discernment guide',
      'Others'
    )
  ),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 10 AND 500),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'archived')),
  contacted BOOLEAN NOT NULL DEFAULT false,
  contacted_at TIMESTAMPTZ,
  contacted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created
  ON public.contact_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_contacted
  ON public.contact_messages (contacted, created_at DESC);

-- ----------------------------------------------------------------------------
-- 12C. CONTACT DIRECTORY SETTINGS (Singleton; Public read, Super Admin manage)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id = true),
  general_email TEXT NOT NULL DEFAULT 'contact@jesusyouthpala.org' CHECK (char_length(trim(general_email)) BETWEEN 3 AND 180),
  general_note TEXT NOT NULL DEFAULT 'Best for general questions · We usually reply within 2 days' CHECK (char_length(trim(general_note)) BETWEEN 0 AND 200),
  director_label TEXT NOT NULL DEFAULT 'DIRECTOR' CHECK (char_length(trim(director_label)) BETWEEN 2 AND 60),
  director_name TEXT NOT NULL DEFAULT 'Rev. Fr. Full Name' CHECK (char_length(trim(director_name)) BETWEEN 2 AND 120),
  director_subtitle TEXT NOT NULL DEFAULT 'Spiritual guidance & pastoral matters' CHECK (char_length(trim(director_subtitle)) BETWEEN 0 AND 160),
  director_phone TEXT NOT NULL DEFAULT '+91 98XXX XXXXX' CHECK (char_length(trim(director_phone)) BETWEEN 7 AND 24),
  director_email TEXT NOT NULL DEFAULT 'director@jesusyouthpala.org' CHECK (char_length(trim(director_email)) BETWEEN 3 AND 180),
  director_photo_asset_id UUID REFERENCES public.media_assets(id) ON DELETE SET NULL,
  coordinator_label TEXT NOT NULL DEFAULT 'ZONAL COORDINATOR' CHECK (char_length(trim(coordinator_label)) BETWEEN 2 AND 60),
  coordinator_name TEXT NOT NULL DEFAULT 'Full Name' CHECK (char_length(trim(coordinator_name)) BETWEEN 2 AND 120),
  coordinator_subtitle TEXT NOT NULL DEFAULT 'Programmes, events & joining a team' CHECK (char_length(trim(coordinator_subtitle)) BETWEEN 0 AND 160),
  coordinator_phone TEXT NOT NULL DEFAULT '+91 98XXX XXXXX' CHECK (char_length(trim(coordinator_phone)) BETWEEN 7 AND 24),
  coordinator_email TEXT NOT NULL DEFAULT 'coordinator@jesusyouthpala.org' CHECK (char_length(trim(coordinator_email)) BETWEEN 3 AND 180),
  coordinator_photo_asset_id UUID REFERENCES public.media_assets(id) ON DELETE SET NULL,
  instagram_url TEXT DEFAULT 'https://instagram.com/jesusyouthpala' CHECK (instagram_url IS NULL OR char_length(trim(instagram_url)) <= 300),
  youtube_url TEXT DEFAULT 'https://youtube.com/@jesusyouthpala' CHECK (youtube_url IS NULL OR char_length(trim(youtube_url)) <= 300),
  facebook_url TEXT DEFAULT 'https://facebook.com/jesusyouthpala' CHECK (facebook_url IS NULL OR char_length(trim(facebook_url)) <= 300),
  whatsapp_url TEXT DEFAULT 'https://chat.whatsapp.com/jesusyouthpala' CHECK (whatsapp_url IS NULL OR char_length(trim(whatsapp_url)) <= 300),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

INSERT INTO public.contact_settings (id) VALUES (true) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.contact_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read contact settings" ON public.contact_settings;
CREATE POLICY "Public read contact settings" ON public.contact_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Super admins manage contact settings" ON public.contact_settings;
CREATE POLICY "Super admins manage contact settings" ON public.contact_settings
  FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public submit contact messages" ON public.contact_messages;
CREATE POLICY "Public submit contact messages" ON public.contact_messages
  FOR INSERT WITH CHECK (
    char_length(trim(full_name)) BETWEEN 2 AND 120
    AND char_length(trim(email)) BETWEEN 3 AND 180
    AND char_length(trim(phone)) BETWEEN 7 AND 24
    AND char_length(trim(message)) BETWEEN 10 AND 500
    AND status = 'new'
    AND contacted = false
  );

DROP POLICY IF EXISTS "Super admins manage contact messages" ON public.contact_messages;
CREATE POLICY "Super admins manage contact messages" ON public.contact_messages
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- ----------------------------------------------------------------------------
-- 13. SCHEMA, TABLE, SEQUENCE & FUNCTION GRANTS
-- (Required so Supabase Data API roles `anon`, `authenticated`, `service_role`
--  can access objects governed by the RLS policies above.)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Service Role (Server-only secret key) gets full access
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Public (`anon`) read access + public prayer intention submission & counters
GRANT SELECT ON
  public.teams,
  public.team_groups,
  public.team_members,
  public.gatherings,
  public.prayer_corner_settings,
  public.rosary_weekly_stats,
  public.rosary_monthly_stats,
  public.prayers,
  public.materials,
  public.gallery_items,
  public.activities,
  public.announcements,
  public.media_assets
TO anon;

GRANT SELECT, INSERT ON public.prayer_requests TO anon;
GRANT INSERT ON public.contact_messages TO anon;

GRANT EXECUTE ON FUNCTION
  public.increment_prayer_amen(UUID),
  public.increment_rosary_count(INTEGER),
  public.default_team_workspace_path(TEXT),
  public.get_my_primary_workspace_path(),
  public.is_active_admin(),
  public.is_super_admin(),
  public.can_read_private_prayer_requests(),
  public.has_team_module_access(UUID, TEXT),
  public.can_manage_prayer_modules(TEXT)
TO anon;

-- Authenticated admins (`authenticated`) — enforced strictly by RLS policies
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION
  public.increment_prayer_amen(UUID),
  public.increment_rosary_count(INTEGER),
  public.default_team_workspace_path(TEXT),
  public.get_my_primary_workspace_path(),
  public.is_active_admin(),
  public.is_super_admin(),
  public.can_read_private_prayer_requests(),
  public.has_team_module_access(UUID, TEXT),
  public.can_manage_prayer_modules(TEXT)
TO authenticated;

-- ----------------------------------------------------------------------------
-- 14. TRANSACTIONAL DISPLAY ORDER REBALANCING RPC
-- Serializes concurrent inserts/reorders/deletes per scope using advisory locks
-- so sequential 1..N ordering is guaranteed without duplicates or gaps.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cms_rebalance_order(
  p_table TEXT,
  p_target_id UUID,
  p_requested_order INTEGER DEFAULT NULL,
  p_mode TEXT DEFAULT 'upsert',
  p_team_id UUID DEFAULT NULL,
  p_group_id UUID DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lock_key TEXT;
  v_ids UUID[];
  v_count INTEGER;
  v_pos INTEGER;
  v_final_ids UUID[];
BEGIN
  IF p_table NOT IN ('teams', 'team_groups', 'team_members', 'prayers', 'materials', 'gallery_items', 'activities', 'announcements') THEN
    RAISE EXCEPTION 'Unsupported ordering table: %', p_table;
  END IF;

  IF p_mode NOT IN ('upsert', 'delete') THEN
    RAISE EXCEPTION 'Unsupported ordering mode: %', p_mode;
  END IF;

  v_lock_key := CASE p_table
    WHEN 'teams' THEN 'teams:global'
    WHEN 'prayers' THEN 'prayers:global'
    WHEN 'materials' THEN 'materials:global'
    WHEN 'gallery_items' THEN 'gallery_items:global'
    WHEN 'activities' THEN 'activities:global'
    WHEN 'announcements' THEN 'announcements:global'
    WHEN 'team_groups' THEN 'team_groups:' || COALESCE(p_team_id::text, '')
    WHEN 'team_members' THEN 'team_members:' || COALESCE(p_team_id::text, '') || ':' || COALESCE(p_group_id::text, 'parent')
  END;

  PERFORM pg_advisory_xact_lock(hashtext(v_lock_key));

  IF p_table = 'teams' THEN
    SELECT COALESCE(array_agg(id ORDER BY display_order ASC, created_at ASC, id ASC), ARRAY[]::UUID[])
    INTO v_ids FROM public.teams WHERE id <> p_target_id;
  ELSIF p_table = 'prayers' THEN
    SELECT COALESCE(array_agg(id ORDER BY display_order ASC, created_at ASC, id ASC), ARRAY[]::UUID[])
    INTO v_ids FROM public.prayers WHERE id <> p_target_id;
  ELSIF p_table = 'materials' THEN
    SELECT COALESCE(array_agg(id ORDER BY display_order ASC, created_at ASC, id ASC), ARRAY[]::UUID[])
    INTO v_ids FROM public.materials WHERE id <> p_target_id;
  ELSIF p_table = 'gallery_items' THEN
    SELECT COALESCE(array_agg(id ORDER BY display_order ASC, created_at ASC, id ASC), ARRAY[]::UUID[])
    INTO v_ids FROM public.gallery_items WHERE id <> p_target_id;
  ELSIF p_table = 'activities' THEN
    SELECT COALESCE(array_agg(id ORDER BY display_order ASC, activity_date DESC, created_at ASC, id ASC), ARRAY[]::UUID[])
    INTO v_ids FROM public.activities WHERE id <> p_target_id;
  ELSIF p_table = 'announcements' THEN
    SELECT COALESCE(array_agg(id ORDER BY display_order ASC, announced_date DESC, created_at ASC, id ASC), ARRAY[]::UUID[])
    INTO v_ids FROM public.announcements WHERE id <> p_target_id;
  ELSIF p_table = 'team_groups' THEN
    SELECT COALESCE(array_agg(id ORDER BY display_order ASC, created_at ASC, id ASC), ARRAY[]::UUID[])
    INTO v_ids FROM public.team_groups WHERE team_id = p_team_id AND id <> p_target_id;
  ELSIF p_table = 'team_members' THEN
    SELECT COALESCE(array_agg(id ORDER BY display_order ASC, created_at ASC, id ASC), ARRAY[]::UUID[])
    INTO v_ids FROM public.team_members
    WHERE team_id = p_team_id
      AND group_id IS NOT DISTINCT FROM p_group_id
      AND id <> p_target_id;
  END IF;

  v_count := COALESCE(array_length(v_ids, 1), 0);

  IF p_mode = 'delete' THEN
    v_final_ids := v_ids;
    v_pos := 0;
  ELSE
    v_pos := GREATEST(1, LEAST(COALESCE(p_requested_order, v_count + 1), v_count + 1));
    IF v_count = 0 THEN
      v_final_ids := ARRAY[p_target_id];
    ELSIF v_pos <= 1 THEN
      v_final_ids := array_prepend(p_target_id, v_ids);
    ELSIF v_pos > v_count THEN
      v_final_ids := array_append(v_ids, p_target_id);
    ELSE
      v_final_ids := v_ids[1 : v_pos - 1] || p_target_id || v_ids[v_pos : v_count];
    END IF;
  END IF;

  IF COALESCE(array_length(v_final_ids, 1), 0) > 0 THEN
    IF p_table = 'teams' THEN
      UPDATE public.teams t
      SET display_order = u.pos::integer
      FROM unnest(v_final_ids) WITH ORDINALITY AS u(id, pos)
      WHERE t.id = u.id AND t.display_order IS DISTINCT FROM u.pos::integer;
    ELSIF p_table = 'prayers' THEN
      UPDATE public.prayers t
      SET display_order = u.pos::integer
      FROM unnest(v_final_ids) WITH ORDINALITY AS u(id, pos)
      WHERE t.id = u.id AND t.display_order IS DISTINCT FROM u.pos::integer;
    ELSIF p_table = 'materials' THEN
      UPDATE public.materials t
      SET display_order = u.pos::integer
      FROM unnest(v_final_ids) WITH ORDINALITY AS u(id, pos)
      WHERE t.id = u.id AND t.display_order IS DISTINCT FROM u.pos::integer;
    ELSIF p_table = 'gallery_items' THEN
      UPDATE public.gallery_items t
      SET display_order = u.pos::integer
      FROM unnest(v_final_ids) WITH ORDINALITY AS u(id, pos)
      WHERE t.id = u.id AND t.display_order IS DISTINCT FROM u.pos::integer;
    ELSIF p_table = 'activities' THEN
      UPDATE public.activities t
      SET display_order = u.pos::integer
      FROM unnest(v_final_ids) WITH ORDINALITY AS u(id, pos)
      WHERE t.id = u.id AND t.display_order IS DISTINCT FROM u.pos::integer;
    ELSIF p_table = 'announcements' THEN
      UPDATE public.announcements t
      SET display_order = u.pos::integer
      FROM unnest(v_final_ids) WITH ORDINALITY AS u(id, pos)
      WHERE t.id = u.id AND t.display_order IS DISTINCT FROM u.pos::integer;
    ELSIF p_table = 'team_groups' THEN
      UPDATE public.team_groups t
      SET display_order = u.pos::integer
      FROM unnest(v_final_ids) WITH ORDINALITY AS u(id, pos)
      WHERE t.id = u.id AND t.display_order IS DISTINCT FROM u.pos::integer;
    ELSIF p_table = 'team_members' THEN
      UPDATE public.team_members t
      SET display_order = u.pos::integer
      FROM unnest(v_final_ids) WITH ORDINALITY AS u(id, pos)
      WHERE t.id = u.id AND t.display_order IS DISTINCT FROM u.pos::integer;
    END IF;
  END IF;

  RETURN v_pos;
END;
$$;

GRANT EXECUTE ON FUNCTION public.cms_rebalance_order(TEXT, UUID, INTEGER, TEXT, UUID, UUID) TO service_role;
