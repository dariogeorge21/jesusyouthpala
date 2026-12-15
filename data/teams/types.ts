export interface TeamItem {
  num: string;
  name: string;
  category: string;
  description: string;
  coordinatorInitials: string;
  coordinatorName: string;
  href: string;
  tintClass: string;
}

export interface TeamFactItem {
  value: string;
  label: string;
}

export interface TeamAboutItem {
  num: string;
  text: string;
}

export interface TeamLeader {
  role: string;
  name: string;
  note: string;
  phoneDisplay: string;
  phoneHref: string;
  whatsappHref: string;
}

export interface TeamUnitCoordinator {
  initials: string;
  role: string;
  name: string;
  phoneDisplay: string;
  phoneHref: string;
}

export interface TeamUnitMember {
  initials: string;
  name: string;
}

export interface TeamUnit {
  idx: string;
  name: string;
  area: string;
  shortSchedule: string;
  fullSchedule: string;
  until: string;
  venue: string;
  directionsQuery: string;
  membersCount: number;
  coordinators: TeamUnitCoordinator[];
  members: TeamUnitMember[];
}

export interface TeamCoreMember {
  initials: string;
  name: string;
  group: string;
}

export interface TeamActivityRecent {
  id: string;
  heldDate: string;
  title: string;
  group: string;
  imageSrc: string;
  imageAlt: string;
  aspect: "4/5" | "square";
  staggered?: boolean;
}

export interface TeamPageData {
  slug: string;
  num: string;
  totalTeams: string;
  categoryLabel: string;
  /** First word(s) before italic emphasis, e.g. "Campus" */
  namePrefix: string;
  /** Italicized last word, e.g. "Team" or "Council" */
  nameEmphasis: string;
  fullName: string;
  tagline: string;
  /** Concise summary shown on the landing page team card; falls back to tagline */
  cardDescription?: string;
  /** Glass card tint class used on the landing page team card */
  tintClass?: string;
  joinCtaLabel: string;
  secondaryCtaLabel: string;
  heroImageSrc: string;
  heroImageAlt: string;
  facts: TeamFactItem[];
  unitsNavLabel: string;
  unitsSectionEyebrow: string;
  unitsSectionTitlePrefix: string;
  unitsSectionTitleEmphasis: string;
  unitsSectionSubtitle: string;
  unitsSearchPlaceholder: string;
  unitsJoinCtaLabel: string;
  aboutHeadlinePrefix: string;
  aboutHeadlineEmphasis: string;
  aboutHeadlineSuffix: string;
  aboutParagraphs: string[];
  whatWeDo: TeamAboutItem[];
  leaders: TeamLeader[];
  units: TeamUnit[];
  defaultUnitIdx: string;
  coreMembersTotalLabel: string;
  coreMembers: TeamCoreMember[];
  memberFilterOptions: string[];
  upcomingActivity: {
    dateBig: string;
    monthYear: string;
    title: string;
    meta: string;
    countdown: string;
    imageSrc: string;
    imageAlt: string;
  };
  recentActivities: TeamActivityRecent[];
  joinHeadlinePrefix: string;
  joinHeadlineEmphasis: string;
  joinSteps: TeamAboutItem[];
  prevTeam: {
    label: string;
    href: string;
  };
  nextTeam: {
    label: string;
    href: string;
  };
}
