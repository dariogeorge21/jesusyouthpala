import type {
  CalendarDayTemplate,
  FeaturedGathering,
  GatheringItem,
  WeeklyScheduleDay,
} from "./types";

export const CALENDAR_TEAM_FILTERS = [
  "Intercession Team",
  "Zonal Council",
  "Campus Team",
  "Teens Team",
  "Music Team",
  "Mission Team",
  "Parish Team",
] as const;

/** Monday 7 December 2026 (base week from Stitch design) */
export const BASE_WEEK_MONDAY = new Date(2026, 11, 7);

export const WEEKLY_CALENDAR_DAYS: CalendarDayTemplate[] = [
  {
    id: "day-mon",
    dayName: "Monday",
    shortName: "MON",
    dayOffset: 0,
    gatherings: [
      {
        id: "mon-intercession",
        title: "Intercession Prayer",
        team: "Intercession Team",
        type: "weekly",
        startTimeLabel: "6:30 PM",
        endTimeLabel: "until 8:00 PM",
        icsStart: "183000",
        icsEnd: "200000",
        recurrenceLabel: "Every Monday",
        venue: "Chapel, Pala",
        directionsQuery: "Chapel+Pala+Kerala",
        contactName: "Riya Thomas",
        contactPhoneDisplay: "+91 98XXX XXXXX",
        contactPhoneHref: "tel:+919800011101",
      },
    ],
  },
  {
    id: "day-tue",
    dayName: "Tuesday",
    shortName: "TUE",
    dayOffset: 1,
    gatherings: [
      {
        id: "tue-immaculate-conception",
        title: "Feast of the Immaculate Conception: Holy Mass & Youth Gathering",
        team: "Zonal Council",
        type: "special",
        startTimeLabel: "5:00 PM",
        endTimeLabel: "until 7:30 PM",
        icsStart: "170000",
        icsEnd: "193000",
        specialNote: "All teams together this evening.",
        venue: "Parish Church, Pala",
        directionsQuery: "St+Thomas+Cathedral+Pala+Kerala",
        contactName: "Arun Jose",
        contactPhoneDisplay: "+91 98XXX XXXXX",
        contactPhoneHref: "tel:+919800011102",
      },
    ],
  },
  {
    id: "day-wed",
    dayName: "Wednesday",
    shortName: "WED",
    dayOffset: 2,
    gatherings: [
      {
        id: "wed-campus",
        title: "Campus Fellowship",
        team: "Campus Team",
        type: "weekly",
        startTimeLabel: "4:30 PM",
        endTimeLabel: "until 6:00 PM",
        icsStart: "163000",
        icsEnd: "180000",
        recurrenceLabel: "Every Wednesday",
        venue: "College Campus, Pala",
        directionsQuery: "St+Thomas+College+Pala+Kerala",
        contactName: "Neha Mathew",
        contactPhoneDisplay: "+91 98XXX XXXXX",
        contactPhoneHref: "tel:+919800011103",
      },
      {
        id: "wed-teens",
        title: "Teens Gathering",
        team: "Teens Team",
        type: "weekly",
        startTimeLabel: "6:30 PM",
        endTimeLabel: "until 7:30 PM",
        icsStart: "183000",
        icsEnd: "193000",
        recurrenceLabel: "Every Wednesday",
        venue: "Parish Hall, Pala",
        directionsQuery: "Parish+Hall+Pala+Kerala",
        contactName: "Toby Sebastian",
        contactPhoneDisplay: "+91 98XXX XXXXX",
        contactPhoneHref: "tel:+919800011104",
      },
    ],
  },
  {
    id: "day-thu",
    dayName: "Thursday",
    shortName: "THU",
    dayOffset: 3,
    gatherings: [],
  },
  {
    id: "day-fri",
    dayName: "Friday",
    shortName: "FRI",
    dayOffset: 4,
    isDefaultToday: true,
    gatherings: [
      {
        id: "fri-carol-practice",
        title: "Christmas Carol Practice",
        team: "Music Team",
        type: "special",
        startTimeLabel: "5:00 PM",
        endTimeLabel: "until 6:30 PM",
        icsStart: "170000",
        icsEnd: "183000",
        specialNote: "Open to everyone who’d like to sing this Christmas.",
        venue: "Parish Hall, Pala",
        directionsQuery: "Parish+Hall+Pala+Kerala",
        contactName: "Kevin Varghese",
        contactPhoneDisplay: "+91 98XXX XXXXX",
        contactPhoneHref: "tel:+919800011105",
      },
      {
        id: "fri-praise-worship",
        title: "Praise & Worship Night",
        team: "Music Team",
        type: "weekly",
        startTimeLabel: "7:00 PM",
        endTimeLabel: "until 9:00 PM",
        icsStart: "190000",
        icsEnd: "210000",
        recurrenceLabel: "Every Friday",
        venue: "Parish Hall, Pala",
        directionsQuery: "Parish+Hall+Pala+Kerala",
        contactName: "Kevin Varghese",
        contactPhoneDisplay: "+91 98XXX XXXXX",
        contactPhoneHref: "tel:+919800011105",
        isNext: true,
      },
    ],
  },
  {
    id: "day-sat",
    dayName: "Saturday",
    shortName: "SAT",
    dayOffset: 5,
    gatherings: [
      {
        id: "sat-mission-prep",
        title: "Mission Outreach Prep",
        team: "Mission Team",
        type: "weekly",
        startTimeLabel: "3:00 PM",
        endTimeLabel: "until 5:00 PM",
        icsStart: "150000",
        icsEnd: "170000",
        recurrenceLabel: "Every Saturday",
        venue: "Youth Centre, Pala",
        directionsQuery: "Jesus+Youth+Centre+Pala+Kerala",
        contactName: "Alen George",
        contactPhoneDisplay: "+91 98XXX XXXXX",
        contactPhoneHref: "tel:+919800011106",
      },
      {
        id: "sat-zonal-council",
        title: "Zonal Council Meeting",
        team: "Zonal Council",
        type: "weekly",
        startTimeLabel: "5:30 PM",
        endTimeLabel: "until 7:00 PM",
        icsStart: "173000",
        icsEnd: "190000",
        venue: "Youth Centre, Pala",
        directionsQuery: "Jesus+Youth+Centre+Pala+Kerala",
        contactName: "Arun Jose",
        contactPhoneDisplay: "+91 98XXX XXXXX",
        contactPhoneHref: "tel:+919800011102",
        cancelledNote: "Not happening this week · Resumes Sat 19 Dec",
      },
    ],
  },
  {
    id: "day-sun",
    dayName: "Sunday",
    shortName: "SUN",
    dayOffset: 6,
    gatherings: [
      {
        id: "sun-parish-prayer",
        title: "Parish Youth Prayer Meeting",
        team: "Parish Team",
        type: "weekly",
        startTimeLabel: "4:00 PM",
        endTimeLabel: "until 6:00 PM",
        icsStart: "160000",
        icsEnd: "180000",
        recurrenceLabel: "Every Sunday",
        venue: "Parish Church, Pala",
        directionsQuery: "St+Thomas+Cathedral+Pala+Kerala",
        contactName: "Jibin George",
        contactPhoneDisplay: "+91 98XXX XXXXX",
        contactPhoneHref: "tel:+919800011107",
      },
    ],
  },
];

function formatTimeRange(startLabel: string, endLabel: string): string {
  const cleanEnd = endLabel.replace(/^until\s+/i, "").trim();
  const startMatch = startLabel.match(/^(.+?)\s+(AM|PM)$/i);
  const endMatch = cleanEnd.match(/^(.+?)\s+(AM|PM)$/i);
  if (
    startMatch &&
    endMatch &&
    startMatch[2].toUpperCase() === endMatch[2].toUpperCase()
  ) {
    return `${startMatch[1]} – ${endMatch[1]} ${endMatch[2].toUpperCase()}`;
  }
  return `${startLabel} – ${cleanEnd}`;
}

function parseIcsMinutes(hhmmss: string): number {
  const hours = Number.parseInt(hhmmss.slice(0, 2), 10) || 0;
  const minutes = Number.parseInt(hhmmss.slice(2, 4), 10) || 0;
  return hours * 60 + minutes;
}

function formatOffsetLabel(index: number, deltaDays: number): string {
  const num = String(index + 1).padStart(2, "0");
  if (deltaDays === 0) return `${num} · TODAY`;
  if (deltaDays === 1) return `${num} · TOMORROW`;
  return `${num} · IN ${deltaDays} DAYS`;
}

/**
 * Derived featured gathering for the landing page ("Happening Now / Up Next"),
 * sourced from the gathering marked `isNext: true` in WEEKLY_CALENDAR_DAYS.
 */
export const FEATURED_GATHERING: FeaturedGathering = (() => {
  for (const day of WEEKLY_CALENDAR_DAYS) {
    const found = day.gatherings.find((g) => g.isNext && !g.cancelledNote);
    if (found) {
      return {
        id: found.id,
        title: found.title,
        team: found.team,
        dayName: day.dayName,
        timeRangeLabel: formatTimeRange(found.startTimeLabel, found.endTimeLabel),
        venue: found.venue,
        startMinutes: parseIcsMinutes(found.icsStart),
        endMinutes: parseIcsMinutes(found.icsEnd),
      };
    }
  }
  const fallbackDay =
    WEEKLY_CALENDAR_DAYS.find((d) => d.gatherings.length > 0) ??
    WEEKLY_CALENDAR_DAYS[0];
  const fallback = fallbackDay.gatherings[0];
  return {
    id: fallback.id,
    title: fallback.title,
    team: fallback.team,
    dayName: fallbackDay.dayName,
    timeRangeLabel: formatTimeRange(fallback.startTimeLabel, fallback.endTimeLabel),
    venue: fallback.venue,
    startMinutes: parseIcsMinutes(fallback.icsStart),
    endMinutes: parseIcsMinutes(fallback.icsEnd),
  };
})();

/**
 * Derived next 3 chronological weekly gatherings for the landing page,
 * starting from the day after the featured gathering.
 */
export const UPCOMING_GATHERINGS: GatheringItem[] = (() => {
  const anchorDayIndex = WEEKLY_CALENDAR_DAYS.findIndex((d) =>
    d.gatherings.some((g) => g.id === FEATURED_GATHERING.id)
  );
  const startIdx = anchorDayIndex >= 0 ? anchorDayIndex : 0;
  const items: GatheringItem[] = [];

  for (let offset = 1; offset <= 7 && items.length < 3; offset++) {
    const day = WEEKLY_CALENDAR_DAYS[(startIdx + offset) % 7];
    for (const g of day.gatherings) {
      if (g.cancelledNote || g.type !== "weekly") continue;
      items.push({
        id: g.id,
        dayOffsetLabel: formatOffsetLabel(items.length, offset),
        timeLabel: `${day.shortName} · ${g.startTimeLabel}`,
        title: g.title,
        team: g.team,
        location: g.venue,
        href: "#gatherings",
      });
      if (items.length >= 3) break;
    }
  }

  return items;
})();

/**
 * Derived Monday–Sunday schedule for WeeklyScheduleModal,
 * staying automatically in sync with WEEKLY_CALENDAR_DAYS.
 */
export const WEEKLY_SCHEDULE: WeeklyScheduleDay[] = WEEKLY_CALENDAR_DAYS.map(
  (day) => ({
    day: day.dayName,
    shortDay: day.shortName,
    gatherings: day.gatherings
      .filter((g) => !g.cancelledNote)
      .map((g) => ({
        id: g.id,
        time: formatTimeRange(g.startTimeLabel, g.endTimeLabel),
        title: g.title,
        team: g.team,
        location: g.venue,
      })),
  })
);

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function formatIcsDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

export function formatDayMonthLong(date: Date): string {
  return `${date.getDate()} ${MONTHS_LONG[date.getMonth()]}`;
}

export function formatWeekRangeLabel(monday: Date, short = false): string {
  const sunday = addDays(monday, 6);
  const startDay = monday.getDate();
  const endDay = sunday.getDate();
  const startMonth = short
    ? MONTHS_SHORT[monday.getMonth()]
    : MONTHS_LONG[monday.getMonth()];
  const endMonth = short
    ? MONTHS_SHORT[sunday.getMonth()]
    : MONTHS_LONG[sunday.getMonth()];

  if (monday.getMonth() === sunday.getMonth()) {
    return short
      ? `${startDay} – ${endDay} ${endMonth}`
      : `${startDay} – ${endDay} ${endMonth} ${sunday.getFullYear()}`;
  }

  return short
    ? `${startDay} ${startMonth} – ${endDay} ${endMonth}`
    : `${startDay} ${startMonth} – ${endDay} ${endMonth} ${sunday.getFullYear()}`;
}

export function downloadIcsEvents(
  events: Array<{
    title: string;
    day: string;
    start: string;
    end: string;
    location: string;
  }>,
  filename: string
) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Jesus Youth Pala//Gatherings Calendar//EN",
  ];

  for (const ev of events) {
    lines.push(
      "BEGIN:VEVENT",
      `SUMMARY:${ev.title} — Jesus Youth Pala`,
      `DTSTART:${ev.day}T${ev.start}`,
      `DTEND:${ev.day}T${ev.end}`,
      `LOCATION:${ev.location}`,
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");

  const blob = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
