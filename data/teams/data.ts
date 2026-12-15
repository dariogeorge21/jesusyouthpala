import { TEAM_DATA as CAMPUS_TEAM } from "./campus-team/data";
import { TEAM_DATA as FORMATION_TEAM } from "./formation-team/data";
import { TEAM_DATA as INTERCESSION_TEAM } from "./intercession-team/data";
import { TEAM_DATA as MISSION_TEAM } from "./mission-team/data";
import { TEAM_DATA as MUSIC_TEAM } from "./music-team/data";
import { TEAM_DATA as PARISH_TEAM } from "./parish-team/data";
import { TEAM_DATA as TEENS_TEAM } from "./teens-team/data";
import { TEAM_DATA as ZONAL_COUNCIL } from "./zonal-council/data";
import type { TeamItem, TeamPageData } from "./types";

export const ALL_TEAMS: TeamPageData[] = [
  ZONAL_COUNCIL,
  CAMPUS_TEAM,
  PARISH_TEAM,
  TEENS_TEAM,
  MUSIC_TEAM,
  INTERCESSION_TEAM,
  FORMATION_TEAM,
  MISSION_TEAM,
];

export const TEAMS_BY_SLUG: Record<string, TeamPageData> = Object.fromEntries(
  ALL_TEAMS.map((team) => [team.slug, team])
);

const DEFAULT_TINT_BY_SLUG: Record<string, string> = {
  "zonal-council": "glass-tint-1",
  "campus-team": "glass-tint-2",
  "parish-team": "glass-tint-4",
  "teens-team": "glass-tint-4",
  "music-team": "glass-tint-5",
  "intercession-team": "glass-tint-1",
  "formation-team": "glass-tint-2",
  "mission-team": "glass-tint-5",
};

const DEFAULT_CARD_DESCRIPTION_BY_SLUG: Record<string, string> = {
  "zonal-council":
    "Discerning the vision and pastoral direction of Jesus Youth Pala while supporting every ministry and local fellowship.",
  "campus-team":
    "Accompanying college and university students across Pala through weekly prayer fellowships, retreats, and mentoring.",
  "parish-team":
    "Rooting the movement in local parishes by nurturing prayer groups, supporting parish youth and building lasting communities of faith.",
  "teens-team":
    "Walking alongside school-going teens with joyful camps, creative sessions, and grounded faith formation.",
  "music-team":
    "Leading the community in praise, worship, and liturgical music at gatherings, retreats, and zonal nights.",
  "intercession-team":
    "Holding the zone, its events, and every submitted prayer intention in faithful adoration and intercession.",
  "formation-team":
    "Preparing talks, catechesis, and discipleship tracks to help young people grow in Scripture and Church teaching.",
  "mission-team":
    "Organising outreach visits, mercy works, and missionary initiatives across villages and neighbouring regions.",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "JY";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const TEAMS_DATA: TeamItem[] = ALL_TEAMS.map((team) => {
  const lead = team.leaders[0];
  const coordinatorName = lead?.name ?? "Coordinator Name";
  return {
    num: team.num,
    name: team.fullName,
    category: team.categoryLabel,
    description:
      team.cardDescription ??
      DEFAULT_CARD_DESCRIPTION_BY_SLUG[team.slug] ??
      team.tagline,
    coordinatorInitials: getInitials(coordinatorName),
    coordinatorName,
    href: `/teams/${team.slug}`,
    tintClass: team.tintClass ?? DEFAULT_TINT_BY_SLUG[team.slug] ?? "glass-tint-1",
  };
});
