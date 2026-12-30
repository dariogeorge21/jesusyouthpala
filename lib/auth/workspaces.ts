import {
  canAccessAnyModule,
  canAccessPrayerModules,
  canAccessTeamModule,
  canReadPrivatePrayerRequests,
  isSuperAdmin,
} from "./permissions";
import type { AdminSession } from "./types";

export interface StaticWorkspaceDefinition {
  key:
    | "council"
    | "campus"
    | "intercession"
    | "mission"
    | "music"
    | "parish"
    | "teens";
  basePath: `/${string}`;
  teamSlug: string;
  label: string;
  shortLabel: string;
  tagline: string;
  isCouncil: boolean;
}

export const STATIC_WORKSPACES: readonly StaticWorkspaceDefinition[] = [
  {
    key: "council",
    basePath: "/council",
    teamSlug: "zonal-council",
    label: "Zonal Council",
    shortLabel: "Council",
    tagline:
      "Primary zone governance, team access control, and cross-ministry publishing.",
    isCouncil: true,
  },
  {
    key: "campus",
    basePath: "/campus",
    teamSlug: "campus-team",
    label: "Campus Ministry",
    shortLabel: "Campus",
    tagline:
      "Manage college fellowships, campus groups, sub-team members, gatherings, and media.",
    isCouncil: false,
  },
  {
    key: "intercession",
    basePath: "/intercession",
    teamSlug: "intercession-team",
    label: "Intercession Ministry",
    shortLabel: "Intercession",
    tagline:
      "Hold the zone in prayer through Prayer Corner intentions, Rosary counter, and prayers.",
    isCouncil: false,
  },
  {
    key: "mission",
    basePath: "/mission",
    teamSlug: "mission-team",
    label: "Mission Ministry",
    shortLabel: "Mission",
    tagline:
      "Manage outreach schedules, mission members, stories, and gallery updates.",
    isCouncil: false,
  },
  {
    key: "music",
    basePath: "/music",
    teamSlug: "music-team",
    label: "Music Ministry",
    shortLabel: "Music",
    tagline:
      "Coordinate worship rehearsals, choir members, event coverage, and media.",
    isCouncil: false,
  },
  {
    key: "parish",
    basePath: "/parish",
    teamSlug: "parish-team",
    label: "Parish Ministry",
    shortLabel: "Parish",
    tagline:
      "Manage parish youth prayer groups, local coordinators, gatherings, and notices.",
    isCouncil: false,
  },
  {
    key: "teens",
    basePath: "/teens",
    teamSlug: "teens-team",
    label: "Teens Ministry",
    shortLabel: "Teens",
    tagline:
      "Organize school-level teen gatherings, youth animators, activities, and media.",
    isCouncil: false,
  },
] as const;

export const ADMIN_WORKSPACE_PREFIXES = [
  "/admin",
  "/council",
  "/campus",
  "/intercession",
  "/mission",
  "/music",
  "/parish",
  "/teens",
  "/portal",
] as const;

const BY_TEAM_SLUG = new Map(
  STATIC_WORKSPACES.map((w) => [w.teamSlug, w])
);

const BY_KEY = new Map<string, StaticWorkspaceDefinition>(
  STATIC_WORKSPACES.map((w) => [w.key, w])
);

export function getWorkspaceDefByKey(
  key: string
): StaticWorkspaceDefinition | null {
  return BY_KEY.get(key) ?? null;
}

export function getWorkspaceDefByTeamSlug(
  teamSlug: string
): StaticWorkspaceDefinition | null {
  return BY_TEAM_SLUG.get(teamSlug) ?? null;
}

export function getWorkspaceBasePath(teamSlug: string): string {
  const found = BY_TEAM_SLUG.get(teamSlug);
  if (found) return found.basePath;
  return `/portal/${encodeURIComponent(teamSlug)}`;
}

export function resolveTeamSlugFromWorkspaceKey(workspaceKey: string): string {
  const found = BY_KEY.get(workspaceKey);
  return found ? found.teamSlug : workspaceKey;
}

export function isAdminWorkspacePath(pathname: string): boolean {
  if (!pathname || typeof pathname !== "string") return false;
  if (!pathname.startsWith("/") || pathname.startsWith("//")) return false;
  if (pathname.includes("\\") || /[\u0000-\u001f\u007f]/.test(pathname)) {
    return false;
  }
  const normalized = pathname.toLowerCase();
  if (
    normalized.includes("/../") ||
    normalized.endsWith("/..") ||
    normalized.includes("%2e") ||
    normalized.includes("%5c")
  ) {
    return false;
  }
  return ADMIN_WORKSPACE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Strictly validates and normalizes a redirectTo query parameter so it can
 * only ever resolve to an internal admin workspace path (prevents open
 * redirects, protocol-relative URLs, CRLF/control chars, and path traversal).
 */
export function sanitizeAdminRedirectPath(raw: string): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return "";
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return "";
  }
  // Reject any explicit URI scheme prefix (e.g., javascript:, data:, http:)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return "";

  try {
    const parsed = new URL(trimmed, "https://internal.local");
    if (parsed.origin !== "https://internal.local") return "";
    if (!isAdminWorkspacePath(parsed.pathname)) return "";
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return "";
  }
}

export interface ParsedWorkspacePath {
  key: string;
  basePath: string;
  teamSlug: string;
  isCouncil: boolean;
  label: string;
}

export function getWorkspaceContextFromPathname(
  pathname: string
): ParsedWorkspacePath | null {
  for (const ws of STATIC_WORKSPACES) {
    if (pathname === ws.basePath || pathname.startsWith(`${ws.basePath}/`)) {
      return {
        key: ws.key,
        basePath: ws.basePath,
        teamSlug: ws.teamSlug,
        isCouncil: ws.isCouncil,
        label: ws.label,
      };
    }
  }

  if (pathname.startsWith("/portal/")) {
    const rest = pathname.slice("/portal/".length);
    const segment = rest.split("/")[0];
    if (segment) {
      const slug = decodeURIComponent(segment);
      return {
        key: slug,
        basePath: `/portal/${segment}`,
        teamSlug: slug,
        isCouncil: false,
        label: slug
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" "),
      };
    }
  }

  return null;
}

export function getPrimaryWorkspacePath(session: AdminSession): string {
  if (!session.isActive) return "/pending-access";
  if (isSuperAdmin(session)) return "/council";

  const firstMembership = session.memberships[0];
  if (!firstMembership) return "/pending-access";
  return getWorkspaceBasePath(firstMembership.team_slug);
}

export function canAccessWorkspace(
  session: AdminSession,
  teamSlug: string
): boolean {
  if (!session.isActive) return false;
  if (isSuperAdmin(session)) return true;
  return session.memberships.some((m) => m.team_slug === teamSlug);
}

export function translateLegacyAdminPath(
  pathname: string,
  session: AdminSession
): string {
  const primaryBase = getPrimaryWorkspacePath(session);
  if (primaryBase === "/pending-access") return primaryBase;

  if (pathname === "/admin" || pathname === "/admin/") {
    return primaryBase;
  }

  const subpath = pathname.slice("/admin".length);
  if (subpath.startsWith("/teams") || subpath.startsWith("/users")) {
    return isSuperAdmin(session) ? `/council${subpath}` : primaryBase;
  }

  return `${primaryBase}${subpath}`;
}

export interface WorkspacePermissions {
  isCouncilWorkspace: boolean;
  isSuper: boolean;
  canTeams: boolean;
  canUsers: boolean;
  canMembers: boolean;
  canGroups: boolean;
  canCalendar: boolean;
  canPrayerCorner: boolean;
  canReadPrivatePrayerRequests: boolean;
  canPrayers: boolean;
  canGalleryImages: boolean;
  canGalleryVideos: boolean;
  canReadActivities: boolean;
  canCreateActivities: boolean;
  canReadAnnouncements: boolean;
  canCreateAnnouncements: boolean;
}

export function getWorkspacePermissions(params: {
  session: AdminSession;
  teamId: string | null;
  teamSlug: string;
  isCouncil: boolean;
}): WorkspacePermissions {
  const { session, teamId, teamSlug, isCouncil } = params;
  const superAdmin = isSuperAdmin(session);

  if (isCouncil && superAdmin) {
    return {
      isCouncilWorkspace: true,
      isSuper: true,
      canTeams: true,
      canUsers: true,
      canMembers: true,
      canGroups: true,
      canCalendar: true,
      canPrayerCorner: true,
      canReadPrivatePrayerRequests: true,
      canPrayers: true,
      canGalleryImages: true,
      canGalleryVideos: true,
      canReadActivities: true,
      canCreateActivities: true,
      canReadAnnouncements: true,
      canCreateAnnouncements: true,
    };
  }

  const scopedCheck = (
    module: Parameters<typeof canAccessAnyModule>[1]
  ): boolean => {
    if (superAdmin) return true;
    if (teamId) {
      return canAccessTeamModule(session, teamId, module);
    }
    return canAccessAnyModule(session, module);
  };

  const canManagePrayerCornerHere =
    superAdmin ||
    (teamSlug === "intercession-team" &&
      canAccessPrayerModules(session, "prayer_corner"));

  const canReadPrivateHere =
    superAdmin || canReadPrivatePrayerRequests(session);

  const canManagePrayersHere =
    superAdmin ||
    (teamSlug === "intercession-team" &&
      canAccessPrayerModules(session, "prayers"));

  return {
    isCouncilWorkspace: isCouncil,
    isSuper: superAdmin,
    canTeams: false,
    canUsers: false,
    canMembers: scopedCheck("team_members"),
    canGroups: scopedCheck("team_groups"),
    canCalendar: scopedCheck("calendar"),
    canPrayerCorner: canManagePrayerCornerHere,
    canReadPrivatePrayerRequests: canReadPrivateHere,
    canPrayers: canManagePrayersHere,
    canGalleryImages: scopedCheck("gallery_images"),
    canGalleryVideos: scopedCheck("gallery_videos"),
    canReadActivities: scopedCheck("activities_read"),
    canCreateActivities: scopedCheck("activities_create"),
    canReadAnnouncements: scopedCheck("announcements_read"),
    canCreateAnnouncements: scopedCheck("announcements_create"),
  };
}
