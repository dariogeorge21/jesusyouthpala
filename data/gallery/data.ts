import type { GalleryTeamTab } from "./types";

export const GALLERY_TEAM_TABS: GalleryTeamTab[] = [
  { value: "all", label: "ALL" },
  { value: "Zonal Council", label: "ZONAL COUNCIL" },
  { value: "Campus Team", label: "CAMPUS" },
  { value: "Parish Team", label: "PARISH" },
  { value: "Teens Team", label: "TEENS" },
  { value: "Music Team", label: "MUSIC" },
  { value: "Intercession Team", label: "INTERCESSION" },
  { value: "Mission Team", label: "MISSION" },
  { value: "Outreach & Evangelisation Team", label: "OUTREACH & EVANGELISATION" },
];

export const MASONRY_HEIGHT_PATTERN = [
  350, 220, 282, 360, 260, 380, 210, 282, 330, 230, 300, 260,
] as const;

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
