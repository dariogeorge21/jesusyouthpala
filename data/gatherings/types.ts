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

export interface GatheringItem {
  id: string;
  dayOffsetLabel: string;
  timeLabel: string;
  title: string;
  team: string;
  location: string;
  href: string;
}

export interface WeeklyScheduleDay {
  day: string;
  shortDay: string;
  gatherings: {
    id: string;
    time: string;
    title: string;
    team: string;
    location: string;
  }[];
}

export interface FeaturedGathering {
  id: string;
  title: string;
  team: string;
  dayName: string;
  timeRangeLabel: string;
  venue: string;
  startMinutes: number;
  endMinutes: number;
}
