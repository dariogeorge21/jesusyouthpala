import { revalidateTag } from "next/cache";

export const CMS_CACHE_TAGS = {
  teams: "cms-teams",
  gatherings: "cms-gatherings",
  prayerCorner: "cms-prayer-corner",
  prayers: "cms-prayers",
  materials: "cms-materials",
  gallery: "cms-gallery",
  activities: "cms-activities",
  announcements: "cms-announcements",
  contactSettings: "cms-contact-settings",
} as const;

export type CmsCacheTag = (typeof CMS_CACHE_TAGS)[keyof typeof CMS_CACHE_TAGS];

/**
 * Next.js 16 signature: pass `{ expire: 0 }` in Route Handlers / Server Actions
 * so public pages reflect CMS updates immediately.
 */
export function invalidateCmsTags(tags: CmsCacheTag[]) {
  for (const tag of tags) {
    revalidateTag(tag, { expire: 0 });
  }
}
