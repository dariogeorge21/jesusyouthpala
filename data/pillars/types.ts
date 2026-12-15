export interface PillarItem {
  num: string;
  tag: string;
  title: string;
  href: string;
  gradientClass: string;
  description: string;
}

export interface PillarPractice {
  num: string;
  title: string;
  description: string;
}

export interface PillarExperienceLink {
  label: string;
  href: string;
}

export interface PillarChapter {
  id: string;
  num: string;
  tag: string;
  title: string;
  essence: string;
  tintClass: string;
  washClass: string;
  imageSide: "left" | "right";
  imageSrc: string;
  imageAlt: string;
  quote: string;
  citation: string;
  meaning: string;
  practices: PillarPractice[];
  startToday: string;
  experienceLinks: PillarExperienceLink[];
}

export interface BeginJourneyCard {
  num: string;
  title: string;
  description: string;
  cta: string;
  href: string;
}
