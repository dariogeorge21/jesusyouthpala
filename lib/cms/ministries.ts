export const OFFICIAL_MINISTRIES = [
  { key: "campus", label: "Campus", teamName: "Campus Team", slug: "campus-team" },
  { key: "teens", label: "Teens", teamName: "Teens Team", slug: "teens-team" },
  { key: "kids", label: "Kids", teamName: "Kids Team", slug: "kids-team" },
  { key: "parish", label: "Parish", teamName: "Parish Team", slug: "parish-team" },
  { key: "family", label: "Family", teamName: "Family Team", slug: "family-team" },
  {
    key: "professionals",
    label: "Professionals",
    teamName: "Professionals Team",
    slug: "professionals-team",
  },
  {
    key: "nurses_healthcare",
    label: "Nurses & Healthcare",
    teamName: "Nurses & Healthcare Team",
    slug: "nurses-healthcare-team",
  },
  {
    key: "mission",
    label: "Mission",
    teamName: "Mission Team",
    slug: "mission-team",
  },
  {
    key: "fulltimers",
    label: "Fulltimers",
    teamName: "Fulltimers Team",
    slug: "fulltimers-team",
  },
  { key: "music", label: "Music", teamName: "Music Team", slug: "music-team" },
  { key: "arts", label: "Arts", teamName: "Arts Team", slug: "arts-team" },
  { key: "media", label: "Media", teamName: "Media Team", slug: "media-team" },
  {
    key: "audio_visual",
    label: "Audio-Visual",
    teamName: "Audio-Visual Team",
    slug: "audio-visual-team",
  },
  {
    key: "theatre",
    label: "Theatre",
    teamName: "Theatre Team",
    slug: "theatre-team",
  },
  {
    key: "technology",
    label: "Technology",
    teamName: "Technology Team",
    slug: "technology-team",
  },
  {
    key: "intercession",
    label: "Intercession",
    teamName: "Intercession Team",
    slug: "intercession-team",
  },
  {
    key: "pro_life",
    label: "Pro-Life",
    teamName: "Pro-Life Team",
    slug: "pro-life-team",
  },
  {
    key: "social_action",
    label: "Social Action",
    teamName: "Social Action Team",
    slug: "social-action-team",
  },
  {
    key: "outreach_evangelisation",
    label: "Outreach & Evangelisation",
    teamName: "Outreach & Evangelisation Team",
    slug: "outreach-evangelisation-team",
  },
  {
    key: "life_situation",
    label: "Life Situation",
    teamName: "Life Situation Team",
    slug: "life-situation-team",
  },
  {
    key: "finance",
    label: "Finance",
    teamName: "Finance Team",
    slug: "finance-team",
  },
  {
    key: "publications",
    label: "Publications",
    teamName: "Publications Team",
    slug: "publications-team",
  },
  {
    key: "formation",
    label: "Formation Team",
    teamName: "Formation Team",
    slug: "formation-team",
  },
] as const;

export type OfficialMinistryDefinition = (typeof OFFICIAL_MINISTRIES)[number];
export type OfficialMinistryKey = OfficialMinistryDefinition["key"];

export const OFFICIAL_MINISTRY_KEYS = [
  "campus",
  "teens",
  "kids",
  "parish",
  "family",
  "professionals",
  "nurses_healthcare",
  "mission",
  "fulltimers",
  "music",
  "arts",
  "media",
  "audio_visual",
  "theatre",
  "technology",
  "intercession",
  "pro_life",
  "social_action",
  "outreach_evangelisation",
  "life_situation",
  "finance",
  "publications",
  "formation",
] as const satisfies readonly [OfficialMinistryKey, ...OfficialMinistryKey[]];

const BY_KEY = new Map<OfficialMinistryKey, OfficialMinistryDefinition>(
  OFFICIAL_MINISTRIES.map((m) => [m.key, m])
);

const BY_SLUG = new Map<string, OfficialMinistryDefinition>(
  OFFICIAL_MINISTRIES.map((m) => [m.slug, m])
);

export function getOfficialMinistryByKey(
  key: string | null | undefined
): OfficialMinistryDefinition | null {
  if (!key) return null;
  return BY_KEY.get(key as OfficialMinistryKey) ?? null;
}

export function getOfficialMinistryLabel(
  key: string | null | undefined
): string | null {
  return getOfficialMinistryByKey(key)?.label ?? null;
}

export function inferOfficialMinistry(
  slug: string | null | undefined,
  name?: string | null | undefined
): OfficialMinistryKey | null {
  const cleanSlug = (slug ?? "").toLowerCase().trim();
  if (cleanSlug) {
    const byExactSlug = BY_SLUG.get(cleanSlug);
    if (byExactSlug) return byExactSlug.key;
  }

  const normalizedName = (name ?? "").toLowerCase().trim();
  if (!normalizedName) return null;

  for (const m of OFFICIAL_MINISTRIES) {
    if (
      normalizedName === m.label.toLowerCase() ||
      normalizedName === m.teamName.toLowerCase()
    ) {
      return m.key;
    }
  }
  return null;
}
