import "server-only";
import { notFound, redirect } from "next/navigation";
import {
  canAccessWorkspace,
  getPrimaryWorkspacePath,
  getWorkspaceBasePath,
  getWorkspaceDefByKey,
  getWorkspacePermissions,
  resolveTeamSlugFromWorkspaceKey,
  type WorkspacePermissions,
} from "@/lib/auth/workspaces";
import { requireAdminPageSession } from "@/lib/auth/rbac";
import type { AdminSession } from "@/lib/auth/types";
import type {
  ActivityRecord,
  AnnouncementRecord,
  GalleryItemRecord,
  GatheringRecord,
  TeamGroupRecord,
  TeamMemberRecord,
  TeamRecord,
} from "@/lib/cms/types";
import { getR2LimitsConfig } from "@/lib/r2/config";
import { fetchR2QuotaStatus } from "@/lib/r2/quota";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface WorkspaceTeamSummary {
  id: string;
  slug: string;
  name: string;
  team_type: "council" | "ministry" | "other";
  description: string;
}

export interface WorkspaceContext {
  session: AdminSession;
  workspaceKey: string;
  basePath: string;
  teamSlug: string;
  teamName: string;
  teamDescription: string;
  isCouncil: boolean;
  isDynamicPortal: boolean;
  team: WorkspaceTeamSummary | null;
  permissions: WorkspacePermissions;
}

export interface WorkspaceSwitchOption {
  slug: string;
  name: string;
  basePath: string;
}

export async function requireWorkspaceContext(
  workspaceKey: string,
  options?: { isDynamicPortal?: boolean }
): Promise<WorkspaceContext> {
  const session = await requireAdminPageSession();
  const staticDef = getWorkspaceDefByKey(workspaceKey);
  const teamSlug = resolveTeamSlugFromWorkspaceKey(workspaceKey);
  const basePath = getWorkspaceBasePath(teamSlug);
  const isCouncil = staticDef?.isCouncil ?? false;

  if (!canAccessWorkspace(session, teamSlug)) {
    redirect(getPrimaryWorkspacePath(session));
  }

  const supabase = await createServerSupabaseClient();
  const { data: teamRow } = await supabase
    .from("teams")
    .select("id, slug, name, team_type, description")
    .eq("slug", teamSlug)
    .maybeSingle();

  if (options?.isDynamicPortal && !teamRow) {
    notFound();
  }

  const permissions = getWorkspacePermissions({
    session,
    teamId: teamRow?.id ?? null,
    teamSlug,
    isCouncil,
  });

  return {
    session,
    workspaceKey,
    basePath,
    teamSlug,
    teamName: teamRow?.name ?? staticDef?.label ?? workspaceKey,
    teamDescription: teamRow?.description ?? staticDef?.tagline ?? "",
    isCouncil,
    isDynamicPortal: Boolean(options?.isDynamicPortal),
    team: teamRow
      ? {
          id: teamRow.id,
          slug: teamRow.slug,
          name: teamRow.name,
          team_type: teamRow.team_type,
          description: teamRow.description,
        }
      : null,
    permissions,
  };
}

export async function loadWorkspaceSwitcherOptions(): Promise<
  WorkspaceSwitchOption[]
> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("teams")
    .select("slug, name")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  return (data ?? []).map((team) => ({
    slug: team.slug,
    name: team.name,
    basePath: getWorkspaceBasePath(team.slug),
  }));
}

export async function loadWorkspaceOverviewData(ctx: WorkspaceContext) {
  const supabase = await createServerSupabaseClient();
  const teamId = ctx.team?.id ?? null;

  const teamsQuery =
    ctx.isCouncil && ctx.permissions.isSuper
      ? supabase.from("teams").select("id", { count: "exact", head: true })
      : supabase
          .from("team_groups")
          .select("id", { count: "exact", head: true })
          .eq("team_id", teamId ?? "00000000-0000-0000-0000-000000000000");

  let gatheringsQuery = supabase
    .from("gatherings")
    .select("id", { count: "exact", head: true });
  let galleryQuery = supabase
    .from("gallery_items")
    .select("id", { count: "exact", head: true });
  let activitiesQuery = supabase
    .from("activities")
    .select("id", { count: "exact", head: true });
  let announcementsQuery = supabase
    .from("announcements")
    .select("id", { count: "exact", head: true });
  let membersQuery = supabase
    .from("team_members")
    .select("id", { count: "exact", head: true });

  if (!ctx.isCouncil && teamId) {
    gatheringsQuery = gatheringsQuery.eq("team_id", teamId);
    galleryQuery = galleryQuery.eq("team_id", teamId);
    activitiesQuery = activitiesQuery.eq("team_id", teamId);
    announcementsQuery = announcementsQuery.eq("team_id", teamId);
    membersQuery = membersQuery.eq("team_id", teamId);
  }

  const [
    primaryCountRes,
    membersRes,
    gatheringsRes,
    prayersRes,
    requestsRes,
    galleryRes,
    activitiesRes,
    announcementsRes,
    quota,
    workspaces,
  ] = await Promise.all([
    teamsQuery,
    membersQuery,
    gatheringsQuery,
    supabase.from("prayers").select("id", { count: "exact", head: true }),
    supabase.from("prayer_requests").select("id", { count: "exact", head: true }),
    galleryQuery,
    activitiesQuery,
    announcementsQuery,
    fetchR2QuotaStatus(),
    ctx.isCouncil && ctx.permissions.isSuper
      ? loadWorkspaceSwitcherOptions()
      : Promise.resolve([] as WorkspaceSwitchOption[]),
  ]);

  const limits = getR2LimitsConfig();

  return {
    counts: {
      teamsOrGroups: primaryCountRes.count ?? 0,
      members: membersRes.count ?? 0,
      gatherings: gatheringsRes.count ?? 0,
      prayers: prayersRes.count ?? 0,
      prayerRequests: requestsRes.count ?? 0,
      gallery: galleryRes.count ?? 0,
      activitiesAndNotices:
        (activitiesRes.count ?? 0) + (announcementsRes.count ?? 0),
    },
    quota: { ...quota, maxFileBytes: limits.maxFileBytes },
    workspaces,
  };
}

export async function loadCouncilTeamsPageData(ctx: WorkspaceContext) {
  if (!ctx.isCouncil || !ctx.permissions.canTeams) {
    redirect(ctx.basePath);
  }

  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("teams")
    .select(
      `
      id, slug, name, display_order, team_type, official_ministry, custom_type_label,
      description, coordinator_name, coordinator_phone, coordinator_image_id, tint_class, is_active,
      media_assets:coordinator_image_id ( public_url )
    `
    )
    .order("display_order", { ascending: true });

  const teams: TeamRecord[] = (data ?? []).map((row) => {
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

  return { teams };
}

export async function loadCouncilUsersPageData(ctx: WorkspaceContext) {
  if (!ctx.isCouncil || !ctx.permissions.canUsers) {
    redirect(ctx.basePath);
  }

  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();

  const [{ data: users }, { data: teams }] = await Promise.all([
    admin
      .from("admin_profiles")
      .select(
        `
        user_id, email, full_name, role, is_active,
        admin_team_memberships (
          id, team_id,
          can_read_announcements, can_create_announcements,
          can_read_activities, can_create_activities,
          can_read_private_prayer_requests, can_manage_prayer_corner, can_manage_prayers,
          can_manage_team_members, can_manage_team_groups,
          can_manage_gallery_images, can_manage_gallery_videos,
          can_manage_calendar,
          teams:team_id ( name, slug )
        )
      `
      )
      .order("created_at", { ascending: true }),
    supabase
      .from("teams")
      .select("id, name, slug")
      .order("display_order", { ascending: true }),
  ]);

  return {
    users: users ?? [],
    teams: teams ?? [],
  };
}

export async function loadWorkspaceMembersPageData(ctx: WorkspaceContext) {
  if (!ctx.permissions.canGroups && !ctx.permissions.canMembers) {
    redirect(ctx.basePath);
  }

  const supabase = await createServerSupabaseClient();
  let teamsQuery = supabase
    .from("teams")
    .select(
      `
      id, name, slug, team_type, coordinator_name, coordinator_phone, coordinator_image_id,
      media_assets:coordinator_image_id ( public_url )
    `
    )
    .order("display_order", { ascending: true });

  let groupsQuery = supabase
    .from("team_groups")
    .select("*")
    .order("display_order", { ascending: true });

  let membersQuery = supabase
    .from("team_members")
    .select(
      `
      id, team_id, group_id, member_tier, role_label, full_name, initials,
      phone_display, photo_asset_id, note, display_order, is_active,
      media_assets:photo_asset_id ( public_url )
    `
    )
    .order("display_order", { ascending: true });

  if (!ctx.isCouncil) {
    const scopedId =
      ctx.team?.id ?? "00000000-0000-0000-0000-000000000000";
    teamsQuery = teamsQuery.eq("id", scopedId);
    groupsQuery = groupsQuery.eq("team_id", scopedId);
    membersQuery = membersQuery.eq("team_id", scopedId);
  }

  const [{ data: teamRows }, { data: groupRows }, { data: memberRows }] =
    await Promise.all([teamsQuery, groupsQuery, membersQuery]);

  const teams: Pick<TeamRecord, "id" | "name" | "slug" | "team_type">[] = (
    teamRows ?? []
  ).map((t) => ({
    id: t.id,
    name: t.name,
    slug: t.slug,
    team_type: t.team_type,
  }));
  const groups: TeamGroupRecord[] = groupRows ?? [];
  const members: TeamMemberRecord[] = (memberRows ?? []).map((row) => {
    const asset = Array.isArray(row.media_assets)
      ? row.media_assets[0]
      : row.media_assets;
    return {
      id: row.id,
      team_id: row.team_id,
      group_id: row.group_id,
      member_tier: row.member_tier,
      role_label: row.role_label,
      full_name: row.full_name,
      initials: row.initials,
      phone_display: row.phone_display,
      photo_asset_id: row.photo_asset_id,
      photo_url: asset?.public_url ?? null,
      note: row.note,
      display_order: row.display_order,
      is_active: row.is_active,
    };
  });

  // Ensure each ministry's designated coordinator also appears in Parent Team with role Coordinator
  for (const t of teamRows ?? []) {
    if (t.team_type !== "ministry" || !t.coordinator_name?.trim()) continue;
    const hasCoordinatorRow = members.some(
      (m) =>
        m.team_id === t.id &&
        !m.group_id &&
        (m.member_tier === "coordinator" ||
          m.full_name.trim().toLowerCase() ===
            t.coordinator_name.trim().toLowerCase())
    );
    if (!hasCoordinatorRow) {
      const coordAsset = Array.isArray(t.media_assets)
        ? t.media_assets[0]
        : t.media_assets;
      const initials =
        t.coordinator_name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((p: string) => p[0]?.toUpperCase() ?? "")
          .join("") || "JY";
      members.unshift({
        id: `team-coord-${t.id}`,
        team_id: t.id,
        group_id: null,
        member_tier: "coordinator",
        role_label: "Coordinator",
        full_name: t.coordinator_name,
        initials,
        phone_display: t.coordinator_phone ?? null,
        photo_asset_id: t.coordinator_image_id ?? null,
        photo_url: coordAsset?.public_url ?? null,
        note: null,
        display_order: 1,
        is_active: true,
      });
    }
  }

  return {
    teams,
    groups,
    members,
    canManageGroups: ctx.permissions.canGroups,
    canManageMembers: ctx.permissions.canMembers,
  };
}

export async function loadWorkspaceGatheringsPageData(ctx: WorkspaceContext) {
  if (!ctx.permissions.canCalendar) {
    redirect(ctx.basePath);
  }

  const supabase = await createServerSupabaseClient();
  let teamsQuery = supabase
    .from("teams")
    .select(
      `
      id, name, slug, team_type, coordinator_name, coordinator_phone, coordinator_image_id,
      media_assets:coordinator_image_id ( public_url )
    `
    )
    .order("display_order", { ascending: true });

  let gatheringsQuery = supabase
    .from("gatherings")
    .select(
      `
      id, title, recurrence_type, day_of_week, specific_date,
      from_time, to_time, location_name, directions_query,
      team_id, group_id, conducted_by, contact_person_name, contact_phone,
      special_note, cancelled_note, is_featured, is_published,
      teams:team_id ( name, slug ),
      team_groups:group_id ( name )
    `
    )
    .order("from_time", { ascending: true });

  let groupsQuery = supabase
    .from("team_groups")
    .select("id, team_id, name, display_order")
    .order("display_order", { ascending: true });

  let membersQuery = supabase
    .from("team_members")
    .select("id, team_id, group_id, full_name, role_label, phone_display, is_active")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  if (!ctx.isCouncil) {
    const scopedId =
      ctx.team?.id ?? "00000000-0000-0000-0000-000000000000";
    teamsQuery = teamsQuery.eq("id", scopedId);
    gatheringsQuery = gatheringsQuery.eq("team_id", scopedId);
    groupsQuery = groupsQuery.eq("team_id", scopedId);
    membersQuery = membersQuery.eq("team_id", scopedId);
  }

  const [
    { data: teamRows },
    { data: gatheringRows },
    { data: groupRows },
    { data: memberRows },
  ] = await Promise.all([
    teamsQuery,
    gatheringsQuery,
    groupsQuery,
    membersQuery,
  ]);

  const allowedTeams: Pick<TeamRecord, "id" | "name">[] = teamRows ?? [];
  const teamGroups = (groupRows ?? []).map((g) => ({
    id: g.id as string,
    team_id: g.team_id as string,
    name: g.name as string,
  }));

  const teamMembers: Array<{
    id: string;
    team_id: string;
    group_id: string | null;
    full_name: string;
    role_label: string;
    phone_display: string | null;
  }> = (memberRows ?? []).map((m) => ({
    id: m.id as string,
    team_id: m.team_id as string,
    group_id: (m.group_id as string | null) ?? null,
    full_name: m.full_name as string,
    role_label: m.role_label as string,
    phone_display: (m.phone_display as string | null) ?? null,
  }));

  for (const t of teamRows ?? []) {
    if (t.coordinator_name) {
      teamMembers.unshift({
        id: `team-coord-${t.id}`,
        team_id: t.id,
        group_id: null,
        full_name: t.coordinator_name,
        role_label: "Coordinator",
        phone_display: t.coordinator_phone ?? null,
      });
    }
  }

  const gatherings: GatheringRecord[] = (gatheringRows ?? []).map((row) => {
    const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
    const group = Array.isArray(row.team_groups)
      ? row.team_groups[0]
      : row.team_groups;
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
      group_id: row.group_id ?? null,
      group_name: group?.name ?? null,
      conducted_by: row.conducted_by,
      contact_person_name: row.contact_person_name,
      contact_phone: row.contact_phone,
      special_note: row.special_note,
      cancelled_note: row.cancelled_note,
      is_featured: row.is_featured,
      is_published: row.is_published,
    };
  });

  return {
    gatherings,
    allowedTeams,
    teamGroups,
    teamMembers,
    isCouncilScope: ctx.isCouncil && ctx.permissions.isSuper,
  };
}

export async function loadWorkspacePrayerCornerPageData(ctx: WorkspaceContext) {
  if (
    !ctx.permissions.canPrayerCorner &&
    !ctx.permissions.canReadPrivatePrayerRequests
  ) {
    redirect(ctx.basePath);
  }

  const todayIst = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [y, m, d] = todayIst.split("-").map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  utcDate.setUTCDate(utcDate.getUTCDate() - ((utcDate.getUTCDay() + 6) % 7));
  const weekStartIst = utcDate.toISOString().slice(0, 10);
  const monthStartIst = `${todayIst.slice(0, 7)}-01`;

  const supabase = await createServerSupabaseClient();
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
      .eq("stat_week", weekStartIst)
      .maybeSingle(),
    supabase
      .from("rosary_monthly_stats")
      .select("hail_mary_count")
      .eq("stat_month", monthStartIst)
      .maybeSingle(),
    supabase
      .from("prayer_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return {
    settings: {
      rosary_counter_enabled: settingsRow?.rosary_counter_enabled ?? true,
      rosary_global_count: Number(settingsRow?.rosary_global_count ?? 0),
      rosary_weekly_count: Number(weeklyRow?.hail_mary_count ?? 0),
      rosary_monthly_count: Number(monthlyRow?.hail_mary_count ?? 0),
    },
    requests: requestRows ?? [],
    canManageSettings: ctx.permissions.canPrayerCorner,
  };
}

export async function loadWorkspacePrayersPageData(ctx: WorkspaceContext) {
  if (!ctx.permissions.canPrayers) {
    redirect(ctx.basePath);
  }

  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("prayers")
    .select("*")
    .order("display_order", { ascending: true });

  return { prayers: data ?? [] };
}

export async function loadWorkspaceMaterialsPageData(ctx: WorkspaceContext) {
  if (!ctx.permissions.canPrayers) {
    redirect(ctx.basePath);
  }

  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("materials")
    .select(
      `
      id, slug, display_order, title, content_format, content, gdrive_url, file_asset_id, excerpt, is_published,
      media_assets:file_asset_id ( public_url, mime_type, original_filename )
    `
    )
    .order("display_order", { ascending: true });

  const materials = (data ?? []).map((row) => {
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

  return { materials };
}

export async function loadWorkspaceGalleryPageData(ctx: WorkspaceContext) {
  if (!ctx.permissions.canGalleryImages && !ctx.permissions.canGalleryVideos) {
    redirect(ctx.basePath);
  }

  const supabase = await createServerSupabaseClient();
  let teamsQuery = supabase
    .from("teams")
    .select(
      `
      id, name, slug, team_type, coordinator_name, coordinator_phone, coordinator_image_id,
      media_assets:coordinator_image_id ( public_url )
    `
    )
    .order("display_order", { ascending: true });

  let galleryQuery = supabase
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
    .order("display_order", { ascending: true })
    .order("captured_date", { ascending: false });

  if (!ctx.isCouncil) {
    const scopedId =
      ctx.team?.id ?? "00000000-0000-0000-0000-000000000000";
    teamsQuery = teamsQuery.eq("id", scopedId);
    galleryQuery = galleryQuery.eq("team_id", scopedId);
  }

  const [{ data: teamRows }, { data: galleryRows }] = await Promise.all([
    teamsQuery,
    galleryQuery,
  ]);

  const allowedTeams: Pick<TeamRecord, "id" | "name">[] = teamRows ?? [];
  const items: GalleryItemRecord[] = (galleryRows ?? []).map((row) => {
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

  return {
    items,
    allowedTeams,
    canManageImages: ctx.permissions.canGalleryImages,
    canManageVideos: ctx.permissions.canGalleryVideos,
    isCouncilScope: ctx.isCouncil && ctx.permissions.isSuper,
  };
}

export async function loadWorkspaceActivitiesPageData(ctx: WorkspaceContext) {
  const {
    canReadActivities,
    canCreateActivities,
    canReadAnnouncements,
    canCreateAnnouncements,
  } = ctx.permissions;

  if (
    !canReadActivities &&
    !canCreateActivities &&
    !canReadAnnouncements &&
    !canCreateAnnouncements
  ) {
    redirect(ctx.basePath);
  }

  const supabase = await createServerSupabaseClient();
  let teamsQuery = supabase
    .from("teams")
    .select(
      `
      id, name, slug, team_type, coordinator_name, coordinator_phone, coordinator_image_id,
      media_assets:coordinator_image_id ( public_url )
    `
    )
    .order("display_order", { ascending: true });

  let activitiesQuery = supabase
    .from("activities")
    .select(
      `
      id, slug, title, activity_date, cover_image_id, fallback_image_url,
      image_alt, summary, description, team_id, display_order, is_published,
      created_at, updated_at,
      media_assets:cover_image_id ( public_url ),
      teams:team_id ( name )
    `
    )
    .order("display_order", { ascending: true })
    .order("activity_date", { ascending: false });

  let announcementsQuery = supabase
    .from("announcements")
    .select(
      `
      id, title, announced_date, description, is_new, team_id, display_order, is_published,
      created_at, updated_at,
      teams:team_id ( name )
    `
    )
    .order("display_order", { ascending: true })
    .order("announced_date", { ascending: false });

  if (!ctx.isCouncil) {
    const scopedId =
      ctx.team?.id ?? "00000000-0000-0000-0000-000000000000";
    teamsQuery = teamsQuery.eq("id", scopedId);
    activitiesQuery = activitiesQuery.eq("team_id", scopedId);
    announcementsQuery = announcementsQuery.eq("team_id", scopedId);
  }

  const [{ data: teamRows }, { data: actRows }, { data: annRows }] =
    await Promise.all([teamsQuery, activitiesQuery, announcementsQuery]);

  const allowedTeams: Pick<TeamRecord, "id" | "name">[] = teamRows ?? [];
  const activities: ActivityRecord[] = (actRows ?? []).map((row, idx) => {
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
      display_order:
        typeof row.display_order === "number" ? row.display_order : idx + 1,
      is_published: row.is_published,
      created_at: (row.created_at as string | null) ?? null,
      updated_at: (row.updated_at as string | null) ?? null,
    };
  });

  const announcements: AnnouncementRecord[] = (annRows ?? []).map((row, idx) => {
    const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
    return {
      id: row.id,
      title: row.title,
      announced_date: row.announced_date,
      description: row.description,
      is_new: row.is_new,
      team_id: row.team_id,
      team_name: team?.name ?? null,
      display_order:
        typeof row.display_order === "number" ? row.display_order : idx + 1,
      is_published: row.is_published,
      created_at: (row.created_at as string | null) ?? null,
      updated_at: (row.updated_at as string | null) ?? null,
    };
  });

  return {
    activities,
    announcements,
    allowedTeams,
    canReadActivities: canReadActivities || canCreateActivities,
    canCreateActivities,
    canReadAnnouncements: canReadAnnouncements || canCreateAnnouncements,
    canCreateAnnouncements,
    isCouncilScope: ctx.isCouncil && ctx.permissions.isSuper,
  };
}

export async function loadWorkspaceMediaPageData(ctx: WorkspaceContext) {
  const supabase = await createServerSupabaseClient();
  const [{ data: assets }, quota] = await Promise.all([
    supabase
      .from("media_assets")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(200),
    fetchR2QuotaStatus(),
  ]);

  const limits = getR2LimitsConfig();

  return {
    assets: assets ?? [],
    quota: { ...quota, maxFileBytes: limits.maxFileBytes },
    canDeleteAll: ctx.permissions.isSuper,
    currentUserId: ctx.session.userId,
  };
}
