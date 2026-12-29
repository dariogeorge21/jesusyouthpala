import { cacheLife, cacheTag } from "next/cache";
import { ACTIVITY_STORIES, ANNOUNCEMENTS } from "@/data/events/data";
import { WEEKLY_CALENDAR_DAYS } from "@/data/gatherings/data";
import { CHURCH_PRAYERS, INITIAL_INTENTIONS } from "@/data/prayer/data";
import { TEAMS_DATA } from "@/data/teams/data";
import type { TeamPageData } from "@/data/teams/types";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { buildWhatsAppHref } from "./adapters";
import { CMS_CACHE_TAGS } from "./cache";
import { inferOfficialMinistry } from "./ministries";
import type {
  ActivityRecord,
  AnnouncementRecord,
  GalleryItemRecord,
  GatheringRecord,
  PrayerCornerSettingsRecord,
  PrayerRecord,
  PrayerRequestRecord,
  TeamRecord,
} from "./types";

function parseTimeString(label: string): string {
  // Converts "6:30 PM" -> "18:30:00" for fallback records
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return "18:00:00";
  let hours = parseInt(match[1], 10);
  const mins = match[2];
  const meridiem = match[3].toUpperCase();
  if (meridiem === "PM" && hours !== 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${mins}:00`;
}

function getFallbackTeams(): TeamRecord[] {
  return TEAMS_DATA.map((t, idx) => {
    const slug = t.href.replace("/teams/", "");
    const teamType = t.category.toLowerCase().includes("council")
      ? "council"
      : "ministry";
    return {
      id: `fallback-team-${idx + 1}`,
      slug,
      name: t.name,
      display_order: idx + 1,
      team_type: teamType,
      official_ministry:
        teamType === "ministry" ? inferOfficialMinistry(slug, t.name) : null,
      custom_type_label: null,
      description: t.description,
      coordinator_name: t.coordinatorName,
      coordinator_phone: null,
      coordinator_image_id: null,
      coordinator_image_url: null,
      tint_class: t.tintClass,
      is_active: true,
    };
  });
}

function getFallbackGatherings(): GatheringRecord[] {
  const rows: GatheringRecord[] = [];
  for (const day of WEEKLY_CALENDAR_DAYS) {
    for (const g of day.gatherings) {
      const fromTime = `${g.icsStart.slice(0, 2)}:${g.icsStart.slice(2, 4)}:00`;
      const toTime = `${g.icsEnd.slice(0, 2)}:${g.icsEnd.slice(2, 4)}:00`;
      rows.push({
        id: g.id,
        title: g.title,
        recurrence_type: g.type === "weekly" ? "recurring" : "dedicated",
        day_of_week: g.type === "weekly" ? day.dayOffset : null,
        specific_date: g.type === "special" ? "2026-12-08" : null,
        from_time: fromTime || parseTimeString(g.startTimeLabel),
        to_time: toTime,
        location_name: g.venue,
        directions_query: g.directionsQuery,
        team_id: null,
        team_name: g.team,
        team_slug: null,
        group_id: null,
        group_name: null,
        conducted_by: g.team,
        contact_person_name: g.contactName,
        contact_phone: g.contactPhoneDisplay,
        special_note: g.specialNote ?? null,
        cancelled_note: g.cancelledNote ?? null,
        is_featured: Boolean(g.isNext),
        is_published: true,
      });
    }
  }
  return rows;
}

function getFallbackActivities(): ActivityRecord[] {
  const dateMap: Record<string, string> = {
    "christmas-carol-night": "2026-12-22",
    "campus-christmas-celebration": "2026-12-18",
    "advent-recollection": "2026-11-30",
    "village-mission-outreach": "2026-11-15",
  };
  return ACTIVITY_STORIES.map((story) => ({
    id: story.id,
    slug: story.id,
    title: story.title,
    activity_date: dateMap[story.id] ?? "2026-12-01",
    cover_image_id: null,
    image_url: story.imageSrc,
    image_alt: story.imageAlt,
    summary: story.summary,
    description: story.description,
    team_id: null,
    team_name: null,
    is_published: true,
  }));
}

function getFallbackAnnouncements(): AnnouncementRecord[] {
  const dateMap: Record<string, string> = {
    "christmas-midnight-mass-choir": "2026-12-21",
    "pala-youth-convention": "2026-12-18",
    "christmas-day-pause": "2026-12-16",
    "outreach-team-coordinator": "2026-12-02",
  };
  return ANNOUNCEMENTS.map((item) => ({
    id: item.id,
    title: item.title,
    announced_date: dateMap[item.id] ?? "2026-12-01",
    description: item.description,
    is_new: Boolean(item.isNew),
    team_id: null,
    team_name: null,
    is_published: true,
  }));
}

function getFallbackPrayers(): PrayerRecord[] {
  return CHURCH_PRAYERS.map((p, idx) => ({
    id: `fallback-prayer-${idx + 1}`,
    slug: p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    display_order: idx + 1,
    prayer_name: p.title,
    content_format: "markdown",
    prayer_content: p.fullText,
    gdrive_url: null,
    excerpt: p.excerpt,
    is_published: true,
  }));
}

function getFallbackPublicIntentions(): PrayerRequestRecord[] {
  return INITIAL_INTENTIONS.map((item) => ({
    id: item.id,
    author_name: item.author,
    request_text: item.text,
    visibility: "public",
    is_approved: true,
    prayed_count: item.count,
    created_at: new Date("2026-12-25T10:00:00Z").toISOString(),
  }));
}

export async function getPublishedTeams(): Promise<TeamRecord[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_CACHE_TAGS.teams);

  if (!hasSupabasePublicEnv()) return getFallbackTeams();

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

  if (error || !data || data.length === 0) return getFallbackTeams();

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

  if (!hasSupabasePublicEnv()) return getFallbackGatherings();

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

  if (error || !data || data.length === 0) return getFallbackGatherings();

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
      rosary_global_count: 12480,
    },
    intentions: getFallbackPublicIntentions(),
  };

  if (!hasSupabasePublicEnv()) return fallback;

  const supabase = createPublicSupabaseClient();
  const [{ data: settingsRow }, { data: requestRows }] = await Promise.all([
    supabase
      .from("prayer_corner_settings")
      .select("rosary_counter_enabled, rosary_global_count")
      .eq("id", 1)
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

  if (!hasSupabasePublicEnv()) return getFallbackPrayers();

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("prayers")
    .select(
      "id, slug, display_order, prayer_name, content_format, prayer_content, gdrive_url, excerpt, is_published"
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data || data.length === 0) return getFallbackPrayers();
  return data;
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

  if (!hasSupabasePublicEnv()) return getFallbackActivities();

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

  if (error || !data || data.length === 0) return getFallbackActivities();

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
      image_url:
        asset?.public_url ?? row.fallback_image_url ?? "/images/carol-night.jpg",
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

  if (!hasSupabasePublicEnv()) return getFallbackAnnouncements();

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

  if (error || !data || data.length === 0) return getFallbackAnnouncements();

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
