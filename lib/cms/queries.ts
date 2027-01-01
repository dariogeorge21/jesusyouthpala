import { cacheLife, cacheTag } from "next/cache";
import type { TeamPageData } from "@/data/teams/types";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { buildWhatsAppHref } from "./adapters";
import { CMS_CACHE_TAGS } from "./cache";
import type {
  ActivityRecord,
  AnnouncementRecord,
  ContactSettingsRecord,
  GalleryItemRecord,
  GatheringRecord,
  PrayerCornerSettingsRecord,
  PrayerRecord,
  MaterialRecord,
  PrayerRequestRecord,
  TeamRecord,
} from "./types";

export async function getPublishedTeams(): Promise<TeamRecord[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.teams);

  if (!hasSupabasePublicEnv()) return [];

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("teams")
    .select(
      `
      id, slug, name, display_order, team_type, official_ministry, custom_type_label,
      description, coordinator_name, coordinator_phone, coordinator_image_id, tint_class, is_active,
      media_assets:coordinator_image_id ( public_url )
    `
    )
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  if (error || !data || data.length === 0) return [];

  return data.map((row) => {
    const asset = Array.isArray(row.media_assets)
      ? row.media_assets[0]
      : row.media_assets;
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      display_order: row.display_order,
      team_type: row.team_type,
      official_ministry: row.official_ministry ?? null,
      custom_type_label: row.custom_type_label,
      description: row.description,
      coordinator_name: row.coordinator_name,
      coordinator_phone: row.coordinator_phone ?? null,
      coordinator_image_id: row.coordinator_image_id,
      coordinator_image_url: asset?.public_url ?? null,
      tint_class: row.tint_class,
      is_active: row.is_active,
    };
  });
}

export async function getPublishedGatherings(): Promise<GatheringRecord[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.gatherings);

  if (!hasSupabasePublicEnv()) return [];

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("gatherings")
    .select(
      `
      id, title, recurrence_type, day_of_week, specific_date,
      from_time, to_time, location_name, directions_query,
      team_id, conducted_by, contact_person_name, contact_phone,
      special_note, cancelled_note, is_featured, is_published,
      teams:team_id ( name, slug )
    `
    )
    .eq("is_published", true)
    .order("from_time", { ascending: true });

  if (error || !data || data.length === 0) return [];

  return data.map((row) => {
    const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
    return {
      id: row.id,
      title: row.title,
      recurrence_type: row.recurrence_type,
      day_of_week: row.day_of_week,
      specific_date: row.specific_date,
      from_time: row.from_time,
      to_time: row.to_time,
      location_name: row.location_name,
      directions_query: row.directions_query,
      team_id: row.team_id,
      team_name: team?.name ?? null,
      team_slug: team?.slug ?? null,
      group_id: null,
      group_name: null,
      conducted_by: row.conducted_by,
      contact_person_name: row.contact_person_name,
      contact_phone: row.contact_phone,
      special_note: row.special_note,
      cancelled_note: row.cancelled_note,
      is_featured: row.is_featured,
      is_published: row.is_published,
    };
  });
}

function getCurrentIstPeriodKeys() {
  const todayIso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [y, m, d] = todayIso.split("-").map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  const daysSinceMonday = (utcDate.getUTCDay() + 6) % 7;
  utcDate.setUTCDate(utcDate.getUTCDate() - daysSinceMonday);
  const weekStart = utcDate.toISOString().slice(0, 10);
  const monthStart = `${todayIso.slice(0, 7)}-01`;
  return { weekStart, monthStart };
}

export async function getPrayerCornerPublicData(): Promise<{
  settings: PrayerCornerSettingsRecord;
  intentions: PrayerRequestRecord[];
}> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.prayerCorner);

  const fallback = {
    settings: {
      rosary_counter_enabled: true,
      rosary_global_count: 0,
      rosary_weekly_count: 0,
      rosary_monthly_count: 0,
    },
    intentions: [],
  };

  if (!hasSupabasePublicEnv()) return fallback;

  const { weekStart, monthStart } = getCurrentIstPeriodKeys();
  const supabase = createPublicSupabaseClient();
  const [
    { data: settingsRow },
    { data: weeklyRow },
    { data: monthlyRow },
    { data: requestRows },
  ] = await Promise.all([
    supabase
      .from("prayer_corner_settings")
      .select("rosary_counter_enabled, rosary_global_count")
      .eq("id", 1)
      .maybeSingle(),
    supabase
      .from("rosary_weekly_stats")
      .select("hail_mary_count")
      .eq("stat_week", weekStart)
      .maybeSingle(),
    supabase
      .from("rosary_monthly_stats")
      .select("hail_mary_count")
      .eq("stat_month", monthStart)
      .maybeSingle(),
    supabase
      .from("prayer_requests")
      .select(
        "id, author_name, request_text, visibility, is_approved, prayed_count, created_at"
      )
      .eq("visibility", "public")
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  return {
    settings: settingsRow
      ? {
          rosary_counter_enabled: settingsRow.rosary_counter_enabled,
          rosary_global_count: Number(settingsRow.rosary_global_count),
          rosary_weekly_count: Number(weeklyRow?.hail_mary_count ?? 0),
          rosary_monthly_count: Number(monthlyRow?.hail_mary_count ?? 0),
        }
      : fallback.settings,
    intentions:
      requestRows && requestRows.length > 0
        ? requestRows
        : fallback.intentions,
  };
}

export async function getPublishedPrayers(): Promise<PrayerRecord[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.prayers);

  if (!hasSupabasePublicEnv()) return [];

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("prayers")
    .select(
      "id, slug, display_order, prayer_name, content_format, prayer_content, gdrive_url, excerpt, is_published"
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data || data.length === 0) return [];
  return data;
}

export async function getPublishedMaterials(): Promise<MaterialRecord[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.materials);

  if (!hasSupabasePublicEnv()) return [];

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("materials")
    .select(
      `
      id, slug, display_order, title, content_format, content, gdrive_url, file_asset_id, excerpt, is_published,
      media_assets:file_asset_id ( public_url, mime_type, original_filename )
    `
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data || data.length === 0) return [];

  return data.map((row) => {
    const asset = Array.isArray(row.media_assets)
      ? row.media_assets[0]
      : row.media_assets;
    return {
      id: row.id,
      slug: row.slug,
      display_order: row.display_order,
      title: row.title,
      content_format: row.content_format,
      content: row.content,
      gdrive_url: row.gdrive_url,
      file_asset_id: row.file_asset_id ?? null,
      file_url: asset?.public_url ?? null,
      file_mime_type: asset?.mime_type ?? null,
      file_name: asset?.original_filename ?? null,
      excerpt: row.excerpt ?? "",
      is_published: row.is_published,
    };
  });
}

export async function getPublishedGallery(): Promise<GalleryItemRecord[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.gallery);

  if (!hasSupabasePublicEnv()) return [];

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("gallery_items")
    .select(
      `
      id, media_type, title, caption, alt_text, media_asset_id,
      external_folder_url, instagram_video_url, team_id,
      captured_date, display_order, is_published,
      media_assets:media_asset_id ( public_url ),
      teams:team_id ( name )
    `
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true })
    .order("captured_date", { ascending: false });

  if (error || !data) return [];

  return data.map((row) => {
    const asset = Array.isArray(row.media_assets)
      ? row.media_assets[0]
      : row.media_assets;
    const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
    return {
      id: row.id,
      media_type: row.media_type,
      title: row.title,
      caption: row.caption,
      alt_text: row.alt_text,
      media_asset_id: row.media_asset_id,
      photo_url: asset?.public_url ?? null,
      external_folder_url: row.external_folder_url,
      instagram_video_url: row.instagram_video_url,
      team_id: row.team_id,
      team_name: team?.name ?? null,
      captured_date: row.captured_date,
      display_order: row.display_order,
      is_published: row.is_published,
    };
  });
}

export async function getPublishedActivities(): Promise<ActivityRecord[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.activities);

  if (!hasSupabasePublicEnv()) return [];

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("activities")
    .select(
      `
      id, slug, title, activity_date, cover_image_id, fallback_image_url,
      image_alt, summary, description, team_id, is_published,
      media_assets:cover_image_id ( public_url ),
      teams:team_id ( name )
    `
    )
    .eq("is_published", true)
    .order("activity_date", { ascending: false })
    .limit(8);

  if (error || !data || data.length === 0) return [];

  return data.map((row) => {
    const asset = Array.isArray(row.media_assets)
      ? row.media_assets[0]
      : row.media_assets;
    const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      activity_date: row.activity_date,
      cover_image_id: row.cover_image_id,
      image_url: asset?.public_url ?? row.fallback_image_url ?? "",
      image_alt: row.image_alt,
      summary: row.summary,
      description: row.description,
      team_id: row.team_id,
      team_name: team?.name ?? null,
      is_published: row.is_published,
    };
  });
}

export async function getPublishedAnnouncements(): Promise<
  AnnouncementRecord[]
> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.announcements);

  if (!hasSupabasePublicEnv()) return [];

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("announcements")
    .select(
      `
      id, title, announced_date, description, is_new, team_id, is_published,
      teams:team_id ( name )
    `
    )
    .eq("is_published", true)
    .order("announced_date", { ascending: false })
    .limit(10);

  if (error || !data || data.length === 0) return [];

  return data.map((row) => {
    const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
    return {
      id: row.id,
      title: row.title,
      announced_date: row.announced_date,
      description: row.description,
      is_new: row.is_new,
      team_id: row.team_id,
      team_name: team?.name ?? null,
      is_published: row.is_published,
    };
  });
}

export async function getTeamPageWithGroupsAndMembers(
  slug: string,
  fallback: TeamPageData
): Promise<TeamPageData> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.teams);

  if (!hasSupabasePublicEnv()) return fallback;

  const supabase = createPublicSupabaseClient();
  const { data: teamRow } = await supabase
    .from("teams")
    .select("id, name, description, coordinator_name")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!teamRow) return fallback;

  const [{ data: groupRows }, { data: memberRows }] = await Promise.all([
    supabase
      .from("team_groups")
      .select("*")
      .eq("team_id", teamRow.id)
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
    supabase
      .from("team_members")
      .select("*")
      .eq("team_id", teamRow.id)
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
  ]);

  const members = memberRows ?? [];
  const groups = groupRows ?? [];

  const leaderRows = members.filter(
    (m) => !m.group_id && m.member_tier === "leader"
  );
  const parentCoreRows = members.filter(
    (m) => !m.group_id && m.member_tier !== "leader"
  );

  const units =
    groups.length > 0
      ? groups.map((g, idx) => {
          const groupMembers = members.filter((m) => m.group_id === g.id);
          const coordinators = groupMembers
            .filter(
              (m) =>
                m.member_tier === "coordinator" ||
                m.member_tier === "assistant_coordinator"
            )
            .map((c) => ({
              initials:
                c.initials ||
                c.full_name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p: string) => p[0]?.toUpperCase() ?? "")
                  .join(""),
              role: c.role_label.toUpperCase(),
              name: c.full_name,
              phoneDisplay: c.phone_display ?? "+91 98XXX XXXXX",
              phoneHref: c.phone_display
                ? `tel:${c.phone_display.replace(/\s+/g, "")}`
                : "#contact",
            }));

          const regularMembers = groupMembers
            .filter(
              (m) =>
                m.member_tier !== "coordinator" &&
                m.member_tier !== "assistant_coordinator"
            )
            .map((m) => ({
              initials:
                m.initials ||
                m.full_name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p: string) => p[0]?.toUpperCase() ?? "")
                  .join(""),
              name: m.full_name,
            }));

          return {
            idx: String(idx + 1).padStart(2, "0"),
            name: g.name,
            area: g.area || "Pala",
            shortSchedule:
              fallback.units[idx]?.shortSchedule ?? "See Gathering Calendar",
            fullSchedule:
              fallback.units[idx]?.fullSchedule ?? "Weekly Prayer Gathering",
            until: fallback.units[idx]?.until ?? "",
            venue: fallback.units[idx]?.venue ?? (g.area || "Pala"),
            directionsQuery: encodeURIComponent(
              fallback.units[idx]?.venue ?? `${g.name} ${g.area || "Pala"}`
            ),
            membersCount:
              g.members_count > 0 ? g.members_count : groupMembers.length,
            coordinators,
            members: regularMembers,
          };
        })
      : fallback.units;

  const coreMembers =
    members.length > 0
      ? [
          ...parentCoreRows.map((m) => ({
            initials: m.initials || "JY",
            name: m.full_name,
            group: m.role_label || fallback.fullName,
          })),
          ...groups.flatMap((g) =>
            members
              .filter((m) => m.group_id === g.id)
              .map((m) => ({
                initials: m.initials || "JY",
                name: m.full_name,
                group: g.name,
              }))
          ),
        ]
      : fallback.coreMembers;

  const memberFilterOptions =
    groups.length > 0
      ? groups.map((g) => g.name)
      : fallback.memberFilterOptions;

  return {
    ...fallback,
    fullName: teamRow.name || fallback.fullName,
    leaders:
      leaderRows.length > 0
        ? leaderRows.map((l) => ({
            role: l.role_label.toUpperCase(),
            name: l.full_name,
            note: l.note ?? "",
            phoneDisplay: l.phone_display ?? "",
            phoneHref: l.phone_display
              ? `tel:${l.phone_display.replace(/\s+/g, "")}`
              : "#contact",
            whatsappHref: buildWhatsAppHref(l.phone_display) ?? "https://wa.me/",
          }))
        : fallback.leaders,
    units,
    defaultUnitIdx: units[0]?.idx ?? fallback.defaultUnitIdx,
    coreMembers: coreMembers.length > 0 ? coreMembers : fallback.coreMembers,
    memberFilterOptions,
  };
}

export const DEFAULT_CONTACT_SETTINGS: ContactSettingsRecord = {
  general_email: "contact@jesusyouthpala.org",
  general_note: "Best for general questions · We usually reply within 2 days",
  director_label: "DIRECTOR",
  director_name: "Rev. Fr. Full Name",
  director_subtitle: "Spiritual guidance & pastoral matters",
  director_phone: "+91 98XXX XXXXX",
  director_email: "director@jesusyouthpala.org",
  director_photo_asset_id: null,
  director_photo_url: null,
  coordinator_label: "ZONAL COORDINATOR",
  coordinator_name: "Full Name",
  coordinator_subtitle: "Programmes, events & joining a team",
  coordinator_phone: "+91 98XXX XXXXX",
  coordinator_email: "coordinator@jesusyouthpala.org",
  coordinator_photo_asset_id: null,
  coordinator_photo_url: null,
  instagram_url: "https://instagram.com/jesusyouthpala",
  youtube_url: "https://youtube.com/@jesusyouthpala",
  facebook_url: "https://facebook.com/jesusyouthpala",
  whatsapp_url: "https://chat.whatsapp.com/jesusyouthpala",
};

export async function getContactSettings(): Promise<ContactSettingsRecord> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.contactSettings);

  if (!hasSupabasePublicEnv()) return DEFAULT_CONTACT_SETTINGS;

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("contact_settings")
    .select(
      `
      general_email, general_note,
      director_label, director_name, director_subtitle, director_phone, director_email, director_photo_asset_id,
      coordinator_label, coordinator_name, coordinator_subtitle, coordinator_phone, coordinator_email, coordinator_photo_asset_id,
      instagram_url, youtube_url, facebook_url, whatsapp_url, updated_at,
      director_photo:director_photo_asset_id ( public_url ),
      coordinator_photo:coordinator_photo_asset_id ( public_url )
    `
    )
    .eq("id", true)
    .maybeSingle();

  if (error || !data) return DEFAULT_CONTACT_SETTINGS;

  const directorPhoto = Array.isArray(data.director_photo)
    ? data.director_photo[0]
    : data.director_photo;
  const coordinatorPhoto = Array.isArray(data.coordinator_photo)
    ? data.coordinator_photo[0]
    : data.coordinator_photo;

  return {
    general_email: data.general_email ?? DEFAULT_CONTACT_SETTINGS.general_email,
    general_note: data.general_note ?? DEFAULT_CONTACT_SETTINGS.general_note,
    director_label: data.director_label ?? DEFAULT_CONTACT_SETTINGS.director_label,
    director_name: data.director_name ?? DEFAULT_CONTACT_SETTINGS.director_name,
    director_subtitle:
      data.director_subtitle ?? DEFAULT_CONTACT_SETTINGS.director_subtitle,
    director_phone: data.director_phone ?? DEFAULT_CONTACT_SETTINGS.director_phone,
    director_email: data.director_email ?? DEFAULT_CONTACT_SETTINGS.director_email,
    director_photo_asset_id: data.director_photo_asset_id ?? null,
    director_photo_url: directorPhoto?.public_url ?? null,
    coordinator_label:
      data.coordinator_label ?? DEFAULT_CONTACT_SETTINGS.coordinator_label,
    coordinator_name:
      data.coordinator_name ?? DEFAULT_CONTACT_SETTINGS.coordinator_name,
    coordinator_subtitle:
      data.coordinator_subtitle ?? DEFAULT_CONTACT_SETTINGS.coordinator_subtitle,
    coordinator_phone:
      data.coordinator_phone ?? DEFAULT_CONTACT_SETTINGS.coordinator_phone,
    coordinator_email:
      data.coordinator_email ?? DEFAULT_CONTACT_SETTINGS.coordinator_email,
    coordinator_photo_asset_id: data.coordinator_photo_asset_id ?? null,
    coordinator_photo_url: coordinatorPhoto?.public_url ?? null,
    instagram_url: data.instagram_url ?? "",
    youtube_url: data.youtube_url ?? "",
    facebook_url: data.facebook_url ?? "",
    whatsapp_url: data.whatsapp_url ?? "",
    updated_at: data.updated_at ?? null,
  };
}
