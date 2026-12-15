export interface PrayerIntention {
  id: string;
  author: string;
  timeAgo: string;
  text: string;
  count: number;
  prayed: boolean;
}

export interface ChurchPrayer {
  num: string;
  title: string;
  excerpt: string;
  fullText: string;
  href: string;
}
