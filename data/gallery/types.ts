export interface GalleryPhotoItem {
  id: string;
  title: string;
  caption?: string | null;
  alt: string;
  imageSrc: string;
  team: string | null;
  dateIso: string;
  dateLabel: string;
  heightPx: number;
  externalFolderUrl?: string | null;
}

export type InstagramPostKind = "reel" | "post" | "carousel";

export interface GalleryInstagramItem {
  id: string;
  kind: InstagramPostKind;
  timeAgoLabel: string;
  caption: string;
  alt: string;
  imageSrc: string | null;
  href: string;
  teamName?: string | null;
}

export interface GalleryTeamTab {
  value: string;
  label: string;
}
