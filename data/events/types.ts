export interface ActivityStory {
  id: string;
  day: string;
  monthYear: string;
  shortDate: string;
  weekday: string;
  fullDateLabel: string;
  title: string;
  summary: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
}

export interface AnnouncementItem {
  id: string;
  day: string;
  month: string;
  timeAgo: string;
  isNew?: boolean;
  title: string;
  description: string;
}
