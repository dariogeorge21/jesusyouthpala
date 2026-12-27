import type { Metadata } from "next";
import { GalleryView } from "@/components/gallery/GalleryView";
import { HeroHeader } from "@/components/hero/HeroHeader";
import { FooterSection } from "@/components/sections/FooterSection";
import {
  FALLBACK_GALLERY_PHOTOS,
  FALLBACK_INSTAGRAM_POSTS,
  formatGalleryDate,
  GALLERY_TEAM_TABS,
  MASONRY_HEIGHT_PATTERN,
} from "@/data/gallery/data";
import type {
  GalleryInstagramItem,
  GalleryPhotoItem,
  GalleryTeamTab,
} from "@/data/gallery/types";
import { getPublishedGallery, getPublishedTeams } from "@/lib/cms/queries";

export const metadata: Metadata = {
  title: "Gallery — Jesus Youth Pala",
  description:
    "Prayer nights, retreats, celebrations and missions: the life of our community in Pala, captured in photographs and moments on Instagram.",
};

export default async function GalleryPage() {
  const [cmsItems, teams] = await Promise.all([
    getPublishedGallery(),
    getPublishedTeams(),
  ]);

  const cmsPhotos = cmsItems.filter(
    (item) => item.media_type === "photo" && Boolean(item.photo_url)
  );
  const cmsVideos = cmsItems.filter(
    (item) => item.media_type === "video" && Boolean(item.instagram_video_url)
  );

  const photos: GalleryPhotoItem[] =
    cmsPhotos.length > 0
      ? cmsPhotos.map((item, idx) => ({
          id: item.id,
          title: item.title,
          caption: item.caption,
          alt: item.alt_text || item.title,
          imageSrc: item.photo_url as string,
          team: item.team_name,
          dateIso: item.captured_date,
          dateLabel: formatGalleryDate(item.captured_date),
          heightPx: MASONRY_HEIGHT_PATTERN[idx % MASONRY_HEIGHT_PATTERN.length],
          externalFolderUrl: item.external_folder_url,
        }))
      : FALLBACK_GALLERY_PHOTOS;

  // Match the Stitch opener trio (carol night, convention, village outreach)
  // for fallback content, or lead with the newest 3 CMS photos when live.
  const featuredTrio: GalleryPhotoItem[] =
    cmsPhotos.length > 0
      ? photos.slice(0, 3)
      : [
          FALLBACK_GALLERY_PHOTOS[0],
          FALLBACK_GALLERY_PHOTOS[5],
          FALLBACK_GALLERY_PHOTOS[9],
        ];

  const instagramPosts: GalleryInstagramItem[] =
    cmsVideos.length > 0
      ? cmsVideos.map((item) => ({
          id: item.id,
          kind: "reel",
          timeAgoLabel: `REEL · ${formatGalleryDate(item.captured_date)}`,
          caption: item.caption || item.title,
          alt: item.alt_text || item.title,
          imageSrc: null,
          href: item.instagram_video_url as string,
          teamName: item.team_name,
        }))
      : FALLBACK_INSTAGRAM_POSTS;

  const knownTeamValues = new Set(GALLERY_TEAM_TABS.map((t) => t.value));
  const extraTabs: GalleryTeamTab[] = [];
  for (const photo of photos) {
    if (photo.team && !knownTeamValues.has(photo.team)) {
      knownTeamValues.add(photo.team);
      extraTabs.push({
        value: photo.team,
        label: photo.team.toUpperCase(),
      });
    }
  }
  const teamTabs: GalleryTeamTab[] = [...GALLERY_TEAM_TABS, ...extraTabs];
  const totalTeamsCount = Math.max(
    teams.length,
    teamTabs.filter((t) => t.value !== "all").length
  );

  return (
    <div className="min-h-screen gallery-page-bg text-on-surface overflow-x-clip relative">
      <HeroHeader />
      <GalleryView
        photos={photos}
        featuredTrio={featuredTrio}
        instagramPosts={instagramPosts}
        teamTabs={teamTabs}
        totalTeamsCount={totalTeamsCount}
      />
      <FooterSection />
    </div>
  );
}
