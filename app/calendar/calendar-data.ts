export type GatheringRecurrence = "weekly" | "special";

export interface CalendarGathering {
  id: string;
  title: string;
  team: string;
  type: GatheringRecurrence;
  startTimeLabel: string;
  endTimeLabel: string;
  /** HHMMSS 24-hour format for .ics export */
  icsStart: string;
  /** HHMMSS 24-hour format for .ics export */
  icsEnd: string;
  recurrenceLabel?: string;
  specialNote?: string;
  venue: string;
  directionsQuery: string;
  contactName: string;
  contactPhoneDisplay: string;
  contactPhoneHref: string;
  isNext?: boolean;
  cancelledNote?: string;
}

export interface CalendarDayTemplate {
  id: string;
  dayName: string;
  shortName: string;
  /** Offset from Monday of the week (0 = Mon, 6 = Sun) */
  dayOffset: number;
  isDefaultToday?: boolean;
  gatherings: CalendarGathering[];
}

export const CALENDAR_TEAM_FILTERS = [
  "Intercession Team",
  "Zonal Council",
  "Campus Team",
  "Teens Team",
  "Music Team",
  "Formation Team",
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
        id: "sat-formation",
        title: "Formation Session",
        team: "Formation Team",
        type: "weekly",
        startTimeLabel: "3:00 PM",
        endTimeLabel: "until 5:00 PM",
        icsStart: "150000",
        icsEnd: "170000",
        recurrenceLabel: "Every Saturday",
        venue: "Youth Centre, Pala",
        directionsQuery: "Jesus+Youth+Centre+Pala+Kerala",
        contactName: "Sneha Kurian",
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
