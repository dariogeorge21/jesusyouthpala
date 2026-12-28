import type { AdminSession, AdminTeamMembership, CmsModuleKey } from "./types";

function hasModulePermission(
  membership: AdminTeamMembership,
  module: CmsModuleKey
): boolean {
  switch (module) {
    case "calendar":
      return membership.can_manage_calendar;
    case "activities_read":
      return membership.can_read_activities || membership.can_create_activities;
    case "activities_create":
      return membership.can_create_activities;
    case "announcements_read":
      return (
        membership.can_read_announcements || membership.can_create_announcements
      );
    case "announcements_create":
      return membership.can_create_announcements;
    case "gallery_images":
      return membership.can_manage_gallery_images;
    case "gallery_videos":
      return membership.can_manage_gallery_videos;
    case "team_members":
      return membership.can_manage_team_members;
    case "team_groups":
      return membership.can_manage_team_groups;
    case "prayers":
      return membership.can_manage_prayers;
    case "prayer_corner":
      return membership.can_manage_prayer_corner;
    case "private_prayer_requests_read":
      return (
        membership.can_read_private_prayer_requests ||
        membership.can_manage_prayer_corner
      );
  }
}

export function isSuperAdmin(session: AdminSession): boolean {
  return session.isActive && session.role === "super_admin";
}

export function canAccessTeamModule(
  session: AdminSession,
  teamId: string | null | undefined,
  module: CmsModuleKey
): boolean {
  if (!session.isActive) return false;
  if (session.role === "super_admin") return true;
  if (!teamId) return false;

  return session.memberships.some(
    (m) => m.team_id === teamId && hasModulePermission(m, module)
  );
}

/**
 * Prayer Corner & Prayers management are restricted to Council + Intercession Team,
 * while reading private prayer requests (including adding to the prayed counter)
 * can also be granted explicitly via `can_read_private_prayer_requests`.
 */
export function canAccessPrayerModules(
  session: AdminSession,
  module: "prayers" | "prayer_corner"
): boolean {
  if (!session.isActive) return false;
  if (session.role === "super_admin") return true;

  return session.memberships.some(
    (m) =>
      m.team_slug === "intercession-team" && hasModulePermission(m, module)
  );
}

export function canReadPrivatePrayerRequests(session: AdminSession): boolean {
  if (!session.isActive) return false;
  if (session.role === "super_admin") return true;

  return session.memberships.some((m) =>
    hasModulePermission(m, "private_prayer_requests_read")
  );
}

export function canAccessAnyModule(
  session: AdminSession,
  module: CmsModuleKey
): boolean {
  if (!session.isActive) return false;
  if (session.role === "super_admin") return true;

  if (module === "prayers" || module === "prayer_corner") {
    return canAccessPrayerModules(session, module);
  }

  return session.memberships.some((m) => hasModulePermission(m, module));
}

export function getAllowedTeamIdsForModule(
  session: AdminSession,
  module: CmsModuleKey
): string[] | "all" {
  if (isSuperAdmin(session)) return "all";
  return session.memberships
    .filter((m) => hasModulePermission(m, module))
    .map((m) => m.team_id);
}
