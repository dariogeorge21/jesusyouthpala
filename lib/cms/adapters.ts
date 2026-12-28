import type {
  CalendarDayTemplate,
  CalendarGathering,
  FeaturedGathering,
  GatheringItem,
  WeeklyScheduleDay,
} from "@/data/gatherings/types";
import type { TeamItem } from "@/data/teams/types";
import { getOfficialMinistryLabel } from "./ministries";
import type { GatheringRecord, TeamRecord } from "./types";

const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

const DAY_SHORTS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "JY";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function formatTime12Hour(time24: string): string {
  const [hStr, mStr] = time24.split(":");
  const h = parseInt(hStr ?? "18", 10);
  const m = mStr ?? "00";
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

export function toMinutes(time24: string): number {
  const [hStr, mStr] = time24.split(":");
  return parseInt(hStr ?? "0", 10) * 60 + parseInt(mStr ?? "0", 10);
}

export function toIcsTime(time24: string): string {
  const [hStr = "18", mStr = "00"] = time24.split(":");
  return `${hStr.padStart(2, "0")}${mStr.padStart(2, "0")}00`;
}

export function buildWhatsAppHref(
  phone: string | null | undefined
): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.length < 7) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

export interface ExtendedTeamItem extends TeamItem {
  coordinatorImageUrl?: string | null;
}

export function adaptTeamsToItems(teams: TeamRecord[]): ExtendedTeamItem[] {
  return teams.map((t, idx) => {
    const officialLabel = getOfficialMinistryLabel(t.official_ministry);
    const category =
      t.team_type === "council"
        ? "Council"
        : t.team_type === "other"
          ? t.custom_type_label || "Team"
          : officialLabel
            ? `${officialLabel} Ministry`
            : "Ministry Team";

    return {
      num: String(idx + 1).padStart(2, "0"),
      name: t.name,
      category,
      description: t.description,
      coordinatorInitials: getInitials(t.coordinator_name),
      coordinatorName: t.coordinator_name,
      coordinatorImageUrl: t.coordinator_image_url,
      href: `/teams/${t.slug}`,
      tintClass: t.tint_class || "glass-tint-1",
    };
  });
}

function getDayOffsetForGathering(g: GatheringRecord): number {
  if (g.recurrence_type === "recurring" && g.day_of_week !== null) {
    return g.day_of_week;
  }
  if (g.specific_date) {
    const d = new Date(`${g.specific_date}T00:00:00`);
    const jsDay = d.getDay(); // 0=Sun..6=Sat
    return jsDay === 0 ? 6 : jsDay - 1;
  }
  return 0;
}

export function adaptGatheringsForSection(gatherings: GatheringRecord[]): {
  featured: FeaturedGathering;
  upcoming: GatheringItem[];
  weeklySchedule: WeeklyScheduleDay[];
} {
  const featuredRecord =
    gatherings.find((g) => g.is_featured && !g.cancelled_note) ?? gatherings[0];

  const featured: FeaturedGathering = featuredRecord
    ? {
        id: featuredRecord.id,
        title: featuredRecord.title,
        team: featuredRecord.team_name ?? featuredRecord.conducted_by,
        dayName: DAY_NAMES[getDayOffsetForGathering(featuredRecord)] ?? "Friday",
        timeRangeLabel: `${formatTime12Hour(featuredRecord.from_time)} – ${formatTime12Hour(featuredRecord.to_time)}`,
        venue: featuredRecord.location_name,
        startMinutes: toMinutes(featuredRecord.from_time),
        endMinutes: toMinutes(featuredRecord.to_time),
      }
    : {
        id: "praise-and-worship",
        title: "Praise & Worship Night",
        team: "Music Team",
        dayName: "Friday",
        timeRangeLabel: "7:00 PM – 9:00 PM",
        venue: "Parish Hall, Pala",
        startMinutes: 19 * 60,
        endMinutes: 21 * 60,
      };

  const upcomingSource = gatherings
    .filter((g) => !g.cancelled_note)
    .slice(0, 3);

  const upcoming: GatheringItem[] = upcomingSource.map((g, idx) => {
    const dayIdx = getDayOffsetForGathering(g);
    const dayLabel =
      g.recurrence_type === "dedicated" && g.specific_date
        ? g.specific_date
        : `${DAY_SHORTS[dayIdx] ?? "DAY"} · ${idx === 0 ? "NEXT" : "WEEKLY"}`;
    return {
      id: g.id,
      dayOffsetLabel: dayLabel,
      timeLabel: formatTime12Hour(g.from_time),
      title: g.title,
      team: g.team_name ?? g.conducted_by,
      location: g.location_name,
      href: "/calendar",
    };
  });

  const weeklySchedule: WeeklyScheduleDay[] = DAY_NAMES.map((day, idx) => ({
    day,
    shortDay: DAY_SHORTS[idx],
    gatherings: gatherings
      .filter((g) => getDayOffsetForGathering(g) === idx)
      .map((g) => ({
        id: g.id,
        time: formatTime12Hour(g.from_time),
        title: g.title,
        team: g.team_name ?? g.conducted_by,
        location: g.location_name,
      })),
  }));

  return { featured, upcoming, weeklySchedule };
}

export function adaptGatheringsForCalendar(
  gatherings: GatheringRecord[]
): CalendarDayTemplate[] {
  return DAY_NAMES.map((dayName, dayOffset) => {
    const dayGatherings: CalendarGathering[] = gatherings
      .filter((g) => getDayOffsetForGathering(g) === dayOffset)
      .map((g) => ({
        id: g.id,
        title: g.title,
        team: g.team_name ?? g.conducted_by,
        type: g.recurrence_type === "recurring" ? "weekly" : "special",
        startTimeLabel: formatTime12Hour(g.from_time),
        endTimeLabel: `until ${formatTime12Hour(g.to_time)}`,
        icsStart: toIcsTime(g.from_time),
        icsEnd: toIcsTime(g.to_time),
        recurrenceLabel:
          g.recurrence_type === "recurring" ? `Every ${dayName}` : undefined,
        specialNote: g.special_note ?? undefined,
        venue: g.location_name,
        directionsQuery:
          g.directions_query ?? encodeURIComponent(g.location_name),
        contactName: g.contact_person_name,
        contactPhoneDisplay: g.contact_phone,
        contactPhoneHref: `tel:${g.contact_phone.replace(/\s+/g, "")}`,
        isNext: g.is_featured,
        cancelledNote: g.cancelled_note ?? undefined,
      }));

    return {
      id: `day-${DAY_SHORTS[dayOffset].toLowerCase()}`,
      dayName,
      shortName: DAY_SHORTS[dayOffset],
      dayOffset,
      isDefaultToday: dayOffset === 4,
      gatherings: dayGatherings,
    };
  });
}
