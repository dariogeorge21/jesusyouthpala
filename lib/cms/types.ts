import type { OfficialMinistryKey } from "./ministries";

export type TeamType = "council" | "ministry" | "other";

export interface TeamRecord {
  id: string;
  slug: string;
  name: string;
  display_order: number;
  team_type: TeamType;
  official_ministry: OfficialMinistryKey | null;
  custom_type_label: string | null;
  description: string;
  coordinator_name: string;
  coordinator_image_id: string | null;
  coordinator_image_url: string | null;
  tint_class: string;
  coordinator_phone: string | null;
  is_active: boolean;
}

export type TeamMemberTier =
  | "leader"
  | "coordinator"
  | "assistant_coordinator"
  | "core_team_coordinator"
  | "core_team_asst_coordinator"
  | "core_member"
  | "responsible"
  | "elder"
  | "chaplain"
  | "animator"
  | "member";

export interface TeamGroupRecord {
  id: string;
  team_id: string;
  display_order: number;
  name: string;
  area: string;
  members_count: number;
  is_active: boolean;
}

export interface TeamMemberRecord {
  id: string;
  team_id: string;
  group_id: string | null;
  member_tier: TeamMemberTier;
  role_label: string;
  full_name: string;
  initials: string;
  phone_display: string | null;
  photo_asset_id: string | null;
  photo_url: string | null;
  note: string | null;
  display_order: number;
  is_active: boolean;
}

export type GatheringType = "recurring" | "dedicated";

export interface GatheringRecord {
  id: string;
  title: string;
  recurrence_type: GatheringType;
  day_of_week: number | null;
  specific_date: string | null;
  from_time: string;
  to_time: string;
  location_name: string;
  directions_query: string | null;
  team_id: string | null;
  team_name: string | null;
  team_slug: string | null;
  group_id: string | null;
  group_name: string | null;
  conducted_by: string;
  contact_person_name: string;
  contact_phone: string;
  special_note: string | null;
  cancelled_note: string | null;
  is_featured: boolean;
  is_published: boolean;
}

export interface PrayerCornerSettingsRecord {
  rosary_counter_enabled: boolean;
  rosary_global_count: number;
  rosary_weekly_count?: number;
  rosary_monthly_count?: number;
}

export interface PrayerRequestRecord {
  id: string;
  author_name: string;
  request_text: string;
  visibility: "public" | "private";
  is_approved: boolean;
  prayed_count: number;
  created_at: string;
}

export type PrayerContentFormat = "markdown" | "plain_text" | "gdrive_link";

export interface PrayerRecord {
  id: string;
  slug: string;
  display_order: number;
  prayer_name: string;
  content_format: PrayerContentFormat;
  prayer_content: string | null;
  gdrive_url: string | null;
  excerpt: string;
  is_published: boolean;
}

export type MaterialContentFormat =
  | "markdown"
  | "plain_text"
  | "gdrive_link"
  | "file_upload";

export interface MaterialRecord {
  id: string;
  slug: string;
  display_order: number;
  title: string;
  content_format: MaterialContentFormat;
  content: string | null;
  gdrive_url: string | null;
  file_asset_id: string | null;
  file_url: string | null;
  file_mime_type: string | null;
  file_name: string | null;
  excerpt: string;
  is_published: boolean;
}

export type GalleryMediaType = "photo" | "video";

export interface GalleryItemRecord {
  id: string;
  media_type: GalleryMediaType;
  title: string;
  caption: string | null;
  alt_text: string;
  media_asset_id: string | null;
  photo_url: string | null;
  external_folder_url: string | null;
  instagram_video_url: string | null;
  team_id: string | null;
  team_name: string | null;
  captured_date: string;
  display_order: number;
  is_published: boolean;
}

export interface ActivityRecord {
  id: string;
  slug: string;
  title: string;
  activity_date: string;
  cover_image_id: string | null;
  image_url: string;
  image_alt: string;
  summary: string;
  description: string;
  team_id: string | null;
  team_name: string | null;
  display_order?: number;
  is_published: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  announced_date: string;
  description: string;
  is_new: boolean;
  team_id: string | null;
  team_name: string | null;
  display_order?: number;
  is_published: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface MediaAssetRecord {
  id: string;
  r2_key: string;
  public_url: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  alt_text: string;
  module: "teams" | "activities" | "gallery" | "general";
  uploaded_by: string | null;
  created_at: string;
}

export interface ContactMessageRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  enquiry_type: string;
  message: string;
  status: "new" | "read" | "replied" | "archived";
  contacted: boolean;
  contacted_at: string | null;
  contacted_by: string | null;
  created_at: string;
}

export interface ContactSettingsRecord {
  general_email: string;
  general_note: string;
  director_label: string;
  director_name: string;
  director_subtitle: string;
  director_phone: string;
  director_email: string;
  director_photo_asset_id: string | null;
  director_photo_url: string | null;
  coordinator_label: string;
  coordinator_name: string;
  coordinator_subtitle: string;
  coordinator_phone: string;
  coordinator_email: string;
  coordinator_photo_asset_id: string | null;
  coordinator_photo_url: string | null;
  instagram_url: string;
  youtube_url: string;
  facebook_url: string;
  whatsapp_url: string;
  updated_at?: string | null;
}
