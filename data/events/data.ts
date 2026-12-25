import type { ActivityStory, AnnouncementItem } from "./types";

export const ACTIVITY_STORIES: ActivityStory[] = [
  {
    id: "christmas-carol-night",
    day: "22",
    monthYear: "DEC 2026",
    shortDate: "22 DEC 2026",
    weekday: "Tuesday",
    fullDateLabel: "22 DEC 2026 · TUESDAY",
    title: "Christmas Carol Night",
    summary:
      "Over 200 young people from across Pala gathered for an evening of carols, prayer and fellowship, ending with a candlelight procession through the parish…",
    description:
      "Over 200 young people from across Pala gathered for an evening of carols, prayer and fellowship, ending with a candlelight procession through the parish courtyard and shared warm refreshments.",
    imageSrc: "/images/carol-night.jpg",
    imageAlt:
      "Young people holding candles and singing carols in a warmly lit parish hall",
  },
  {
    id: "campus-christmas-celebration",
    day: "18",
    monthYear: "DEC 2026",
    shortDate: "18 DEC 2026",
    weekday: "Friday",
    fullDateLabel: "18 DEC 2026 · FRIDAY",
    title: "Campus Christmas Celebration",
    summary:
      "Students from seven colleges across Pala came together to share homemade cake, carols and testimonies of faith before heading home for the Christmas break.",
    description:
      "Students from seven colleges across Pala came together to share homemade cake, carols and testimonies of faith before heading home for the Christmas break.",
    imageSrc: "/images/campus-christmas-celebration.jpg",
    imageAlt: "Students sharing cake and laughter in a college hall",
  },
  {
    id: "advent-recollection",
    day: "30",
    monthYear: "NOV 2026",
    shortDate: "30 NOV 2026",
    weekday: "Monday",
    fullDateLabel: "30 NOV 2026 · MONDAY",
    title: "Advent Recollection",
    summary:
      "A quiet evening of Scripture reflection, silent adoration and reconciliation to prepare our hearts for Advent.",
    description:
      "A quiet evening of Scripture reflection, silent adoration and reconciliation to prepare our hearts for Advent.",
    imageSrc: "/images/retreat-circle.jpg",
    imageAlt: "A quiet prayer circle in a chapel with soft window light",
  },
  {
    id: "village-mission-outreach",
    day: "15",
    monthYear: "NOV 2026",
    shortDate: "15 NOV 2026",
    weekday: "Sunday",
    fullDateLabel: "15 NOV 2026 · SUNDAY",
    title: "Village Mission Outreach",
    summary:
      "Volunteers spent the weekend visiting families in rural Pala, sharing warm meals, listening to stories and praying together.",
    description:
      "Volunteers spent the weekend visiting families in rural Pala, sharing warm meals, listening to stories and praying together.",
    imageSrc: "/images/village-outreach.jpg",
    imageAlt: "Young volunteers with families in a rural Kerala setting",
  },
];

export const ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "christmas-midnight-mass-choir",
    day: "21",
    month: "DEC",
    timeAgo: "2 days ago",
    isNew: true,
    title: "Christmas Midnight Mass: youth choir rehearsal",
    description:
      "Final rehearsal on 24 December at 6:00 PM in the Parish Hall. All choir members, please be on time.",
  },
  {
    id: "pala-youth-convention",
    day: "18",
    month: "DEC",
    timeAgo: "5 days ago",
    isNew: true,
    title: "Pala Youth Convention: registrations open",
    description:
      "Register by 10 January for the convention on 23–25 January. Forms are available from your team coordinator.",
  },
  {
    id: "christmas-day-pause",
    day: "16",
    month: "DEC",
    timeAgo: "1 week ago",
    isNew: false,
    title: "No gatherings on Christmas Day",
    description:
      "All weekly gatherings pause on 25 December and resume on 26 December. Merry Christmas!",
  },
  {
    id: "formation-team-coordinator",
    day: "02",
    month: "DEC",
    timeAgo: "3 weeks ago",
    isNew: false,
    title: "Welcoming our new Formation Team coordinator",
    description:
      "We’re delighted to welcome a new coordinator to lead formation for the year ahead.",
  },
];
