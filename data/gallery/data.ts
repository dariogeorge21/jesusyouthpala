import type {
  GalleryInstagramItem,
  GalleryPhotoItem,
  GalleryTeamTab,
} from "./types";

export const GALLERY_TEAM_TABS: GalleryTeamTab[] = [
  { value: "all", label: "ALL" },
  { value: "Zonal Council", label: "ZONAL COUNCIL" },
  { value: "Campus Team", label: "CAMPUS" },
  { value: "Parish Team", label: "PARISH" },
  { value: "Teens Team", label: "TEENS" },
  { value: "Music Team", label: "MUSIC" },
  { value: "Intercession Team", label: "INTERCESSION" },
  { value: "Formation Team", label: "FORMATION" },
  { value: "Mission Team", label: "MISSION" },
];

export const MASONRY_HEIGHT_PATTERN = [
  350, 220, 282, 360, 260, 380, 210, 282, 330, 230, 300, 260,
] as const;

export const FALLBACK_GALLERY_PHOTOS: GalleryPhotoItem[] = [
  {
    id: "carol-candles-procession",
    title: "Lighting candles before the carol procession",
    alt: "Candlelit carol singing in Pala",
    imageSrc: "/images/carol-night.jpg",
    team: "Music Team",
    dateIso: "2026-12-22",
    dateLabel: "22 DEC 2026",
    heightPx: 350,
  },
  {
    id: "freshers-fellowship-prayer",
    title: "Freshers welcomed with prayer and laughter",
    alt: "Young people welcoming freshers with prayer and laughter",
    imageSrc: "/images/pillar_04_fellowship.jpg",
    team: "Campus Team",
    dateIso: "2026-12-19",
    dateLabel: "19 DEC 2026",
    heightPx: 220,
  },
  {
    id: "quiet-moment-adoration",
    title: "A quiet moment during adoration",
    alt: "Candlelit adoration prayer moment in chapel",
    imageSrc: "/images/pillar_01_prayer.jpg",
    team: "Intercession Team",
    dateIso: "2026-12-15",
    dateLabel: "15 DEC 2026",
    heightPx: 282,
  },
  {
    id: "serving-village-outreach",
    title: "Serving lunch at the village outreach",
    alt: "Young volunteers serving families at the village outreach",
    imageSrc: "/images/pillar_06_service.jpg",
    team: "Mission Team",
    dateIso: "2026-12-12",
    dateLabel: "12 DEC 2026",
    heightPx: 360,
  },
  {
    id: "teens-retreat-circle",
    title: "Teens camp: morning worship and prayer circle",
    alt: "Small prayer circle gathered during the retreat",
    imageSrc: "/images/retreat-circle.jpg",
    team: "Teens Team",
    dateIso: "2026-12-08",
    dateLabel: "08 DEC 2026",
    heightPx: 260,
  },
  {
    id: "convention-volunteers",
    title: "Convention volunteers before the doors opened",
    alt: "Convention crowd with raised hands in worship",
    imageSrc: "/images/youth-convention.jpg",
    team: null,
    dateIso: "2026-12-04",
    dateLabel: "04 DEC 2026",
    heightPx: 380,
  },
  {
    id: "bible-sharing-formation",
    title: "Bible sharing circle at the formation day",
    alt: "Open Scripture and hands in prayer during formation day",
    imageSrc: "/images/pillar_02_word.jpg",
    team: "Formation Team",
    dateIso: "2026-11-30",
    dateLabel: "30 NOV 2026",
    heightPx: 210,
  },
  {
    id: "parish-colonnade-gathering",
    title: "Parish youth gathering under the colonnade",
    alt: "Quiet sunlit colonnade where parish youth gather",
    imageSrc: "/images/pillar_hero_colonnade.jpg",
    team: "Parish Team",
    dateIso: "2026-11-26",
    dateLabel: "26 NOV 2026",
    heightPx: 282,
  },
  {
    id: "campus-christmas-cake",
    title: "Sharing Christmas cake on campus",
    alt: "Students sharing cake and celebrating Christmas on campus",
    imageSrc: "/images/campus-christmas-celebration.jpg",
    team: "Campus Team",
    dateIso: "2026-11-22",
    dateLabel: "22 NOV 2026",
    heightPx: 330,
  },
  {
    id: "zonal-annual-planning",
    title: "Zonal leaders gathering for annual planning",
    alt: "Volunteers serving together in a rural Kerala community",
    imageSrc: "/images/village-outreach.jpg",
    team: "Zonal Council",
    dateIso: "2026-11-18",
    dateLabel: "18 NOV 2026",
    heightPx: 230,
  },
  {
    id: "evening-praise-rehearsal",
    title: "Evening praise and acoustic rehearsal",
    alt: "Youth sharing music and praise in evangelisation gathering",
    imageSrc: "/images/pillar_05_evangelisation.jpg",
    team: "Music Team",
    dateIso: "2026-11-14",
    dateLabel: "14 NOV 2026",
    heightPx: 300,
  },
  {
    id: "candlelit-cathedral-mass",
    title: "Candlelit evening Mass at the cathedral",
    alt: "Warmly lit altar during evening Mass at the cathedral",
    imageSrc: "/images/pillar_03_sacraments.jpg",
    team: "Parish Team",
    dateIso: "2026-10-14",
    dateLabel: "14 OCT 2026",
    heightPx: 290,
  },
];

export const FALLBACK_INSTAGRAM_POSTS: GalleryInstagramItem[] = [
  {
    id: "ig-carol-practice",
    kind: "reel",
    timeAgoLabel: "REEL · 2 DAYS AGO",
    caption: "Carol singing practice before Midnight Mass",
    alt: "Worship team leading music rehearsal",
    imageSrc: "/images/pillar_05_evangelisation.jpg",
    href: "https://instagram.com/jesusyouthpala",
  },
  {
    id: "ig-campus-christmas",
    kind: "carousel",
    timeAgoLabel: "POST · 4 DAYS AGO",
    caption: "Campus Christmas celebration at Engineering College",
    alt: "Students celebrating Christmas on campus",
    imageSrc: "/images/campus-christmas-celebration.jpg",
    href: "https://instagram.com/jesusyouthpala",
  },
  {
    id: "ig-candlelight-procession",
    kind: "reel",
    timeAgoLabel: "REEL · 6 DAYS AGO",
    caption: "Candlelight procession across the parish courtyard",
    alt: "Candlelight procession during carol night",
    imageSrc: "/images/carol-night.jpg",
    href: "https://instagram.com/jesusyouthpala",
  },
  {
    id: "ig-morning-fellowship",
    kind: "post",
    timeAgoLabel: "POST · 1 WEEK AGO",
    caption: "Morning fellowship circle on the steps",
    alt: "Young people sharing fellowship together",
    imageSrc: "/images/pillar_04_fellowship.jpg",
    href: "https://instagram.com/jesusyouthpala",
  },
  {
    id: "ig-youth-convention",
    kind: "reel",
    timeAgoLabel: "REEL · 2 WEEKS AGO",
    caption: "Pala Youth Convention worship night",
    alt: "Convention crowd in worship",
    imageSrc: "/images/youth-convention.jpg",
    href: "https://instagram.com/jesusyouthpala",
  },
  {
    id: "ig-sunrise-prayer",
    kind: "post",
    timeAgoLabel: "POST · 2 WEEKS AGO",
    caption: "Morning prayer with Intercession Team",
    alt: "Quiet morning prayer in chapel",
    imageSrc: "/images/pillar_01_prayer.jpg",
    href: "https://instagram.com/jesusyouthpala",
  },
  {
    id: "ig-teens-retreat",
    kind: "reel",
    timeAgoLabel: "REEL · 3 WEEKS AGO",
    caption: "Acoustic worship and prayer circle at Teens Camp",
    alt: "Retreat prayer circle gathered together",
    imageSrc: "/images/retreat-circle.jpg",
    href: "https://instagram.com/jesusyouthpala",
  },
  {
    id: "ig-village-outreach",
    kind: "carousel",
    timeAgoLabel: "POST · 3 WEEKS AGO",
    caption: "Serving families at our rural village outreach",
    alt: "Outreach team serving families in Pala",
    imageSrc: "/images/village-outreach.jpg",
    href: "https://instagram.com/jesusyouthpala",
  },
  {
    id: "ig-quiet-adoration",
    kind: "reel",
    timeAgoLabel: "REEL · 1 MONTH AGO",
    caption: "Quiet adoration before the Blessed Sacrament",
    alt: "Quiet chapel interior during adoration",
    imageSrc: "/images/pillar_03_sacraments.jpg",
    href: "https://instagram.com/jesusyouthpala",
  },
];

export const INSTAGRAM_HANDLE = "@jesusyouthpala";
export const INSTAGRAM_PROFILE_URL = "https://instagram.com/jesusyouthpala";

const MONTH_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

export function formatGalleryDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  const day = String(dt.getUTCDate()).padStart(2, "0");
  const month = MONTH_SHORT[dt.getUTCMonth()] ?? "DEC";
  const year = dt.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

export function formatRelativeDateLabel(isoDate: string): string {
  return formatGalleryDate(isoDate);
}
