import type { EventFeature } from "./types";

export const UPCOMING_EVENTS: EventFeature[] = [
  {
    id: "christmas-carol-night",
    day: "22",
    month: "DEC",
    weekday: "Tuesday",
    title: "Christmas Carol Night",
    team: "Music Team",
    meta: "Music Team · In 11 days",
    imageSrc: "/images/carol-night.jpg",
    imageAlt:
      "Young people at a candlelit Christmas carol night in Kerala holding glowing candles under warm string lights",
    href: "#activities",
    actionLabel: "DETAILS ↗",
  },
  {
    id: "pala-youth-convention",
    day: "14",
    month: "JAN",
    weekday: "Thursday",
    title: "Youth Convention",
    team: "Formation Team",
    meta: "Formation Team · In 34 days",
    imageSrc: "/images/youth-convention.jpg",
    imageAlt:
      "Young people with raised hands in worship inside a bright airy convention hall in Kerala",
    href: "#activities",
    actionLabel: "DETAILS ↗",
  },
];

export const RECENT_EVENTS: EventFeature[] = [
  {
    id: "silent-prayer-retreat",
    month: "18 NOV",
    title: "Silent Prayer Retreat",
    team: "Parish Team",
    meta: "Parish Team · Recently held",
    imageSrc: "/images/retreat-circle.jpg",
    imageAlt:
      "Youth retreat circle sitting together in prayer and reflection in a sunlit Kerala courtyard",
    href: "#activities",
    actionLabel: "GALLERY ↗",
  },
  {
    id: "village-outreach",
    month: "04 NOV",
    title: "Village Outreach Visit",
    team: "Mission Team",
    meta: "Mission Team · Recently held",
    imageSrc: "/images/village-outreach.jpg",
    imageAlt:
      "Catholic youth volunteers on a warm community outreach visit in a Kerala village",
    href: "#activities",
    actionLabel: "GALLERY ↗",
  },
];
