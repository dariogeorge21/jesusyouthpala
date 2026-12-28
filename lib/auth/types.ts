export type AdminRole = "super_admin" | "team_admin";

export type CmsModuleKey =
  | "calendar"
  | "activities_read"
  | "activities_create"
  | "announcements_read"
  | "announcements_create"
  | "gallery_images"
  | "gallery_videos"
  | "team_members"
  | "team_groups"
  | "prayers"
  | "prayer_corner"
  | "private_prayer_requests_read";

export interface TeamPermissionFlags {
  can_read_announcements: boolean;
  can_create_announcements: boolean;
  can_read_activities: boolean;
  can_create_activities: boolean;
  can_read_private_prayer_requests: boolean;
  can_manage_prayer_corner: boolean;
  can_manage_prayers: boolean;
  can_manage_team_members: boolean;
  can_manage_team_groups: boolean;
  can_manage_gallery_images: boolean;
  can_manage_gallery_videos: boolean;
  can_manage_calendar: boolean;
}

export interface AdminTeamMembership extends TeamPermissionFlags {
  id: string;
  team_id: string;
  team_slug: string;
  team_name: string;
  team_type: "council" | "ministry" | "other";
}

export interface AdminSession {
  userId: string;
  email: string;
  fullName: string;
  role: AdminRole;
  isActive: boolean;
  memberships: AdminTeamMembership[];
}
