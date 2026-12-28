import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  canAccessAnyModule,
  canAccessPrayerModules,
  canAccessTeamModule,
  canReadPrivatePrayerRequests,
  getAllowedTeamIdsForModule,
  isSuperAdmin,
} from "./permissions";
import type { AdminSession, AdminTeamMembership } from "./types";

export {
  canAccessAnyModule,
  canAccessPrayerModules,
  canAccessTeamModule,
  canReadPrivatePrayerRequests,
  getAllowedTeamIdsForModule,
  isSuperAdmin,
};

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export type AdminAuthState =
  | { status: "unauthenticated" }
  | {
      status: "not_provisioned";
      email: string;
      reasonCode: "unassigned" | "disabled" | "unavailable";
    }
  | { status: "authorized"; session: AdminSession };

export async function getAdminAuthState(): Promise<AdminAuthState> {
  await connection();

  if (!hasSupabasePublicEnv()) {
    return { status: "unauthenticated" };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { status: "unauthenticated" };
  }

  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("user_id, email, full_name, role, is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError) {
    return {
      status: "not_provisioned",
      email: user.email ?? "",
      reasonCode: "unavailable",
    };
  }

  if (!profile) {
    return {
      status: "not_provisioned",
      email: user.email ?? "",
      reasonCode: "unassigned",
    };
  }

  if (!profile.is_active) {
    return {
      status: "not_provisioned",
      email: user.email ?? "",
      reasonCode: "disabled",
    };
  }

  const { data: rows } = await supabase
    .from("admin_team_memberships")
    .select(
      `
      id,
      team_id,
      can_read_announcements,
      can_create_announcements,
      can_read_activities,
      can_create_activities,
      can_read_private_prayer_requests,
      can_manage_prayer_corner,
      can_manage_prayers,
      can_manage_team_members,
      can_manage_team_groups,
      can_manage_gallery_images,
      can_manage_gallery_videos,
      can_manage_calendar,
      teams:team_id (
        slug,
        name,
        team_type
      )
    `
    )
    .eq("user_id", user.id);

  const memberships: AdminTeamMembership[] = (rows ?? [])
    .map((row) => {
      const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
      if (!team) return null;
      return {
        id: row.id,
        team_id: row.team_id,
        team_slug: team.slug,
        team_name: team.name,
        team_type: team.team_type,
        can_read_announcements: Boolean(row.can_read_announcements),
        can_create_announcements: Boolean(row.can_create_announcements),
        can_read_activities: Boolean(row.can_read_activities),
        can_create_activities: Boolean(row.can_create_activities),
        can_read_private_prayer_requests: Boolean(
          row.can_read_private_prayer_requests
        ),
        can_manage_prayer_corner: Boolean(row.can_manage_prayer_corner),
        can_manage_prayers: Boolean(row.can_manage_prayers),
        can_manage_team_members: Boolean(row.can_manage_team_members),
        can_manage_team_groups: Boolean(row.can_manage_team_groups),
        can_manage_gallery_images: Boolean(row.can_manage_gallery_images),
        can_manage_gallery_videos: Boolean(row.can_manage_gallery_videos),
        can_manage_calendar: Boolean(row.can_manage_calendar),
      };
    })
    .filter((item): item is AdminTeamMembership => item !== null);

  return {
    status: "authorized",
    session: {
      userId: profile.user_id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role,
      isActive: profile.is_active,
      memberships,
    },
  };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const state = await getAdminAuthState();
  return state.status === "authorized" ? state.session : null;
}

export async function requireAdminPageSession(): Promise<AdminSession> {
  const state = await getAdminAuthState();
  if (state.status === "unauthenticated") {
    redirect("/login");
  }
  if (state.status === "not_provisioned") {
    redirect("/pending-access");
  }
  return state.session;
}

export async function requireAdminApiSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new AuthError("Authentication required.", 401);
  }
  return session;
}

export async function requireSuperAdminApiSession(): Promise<AdminSession> {
  const session = await requireAdminApiSession();
  if (!isSuperAdmin(session)) {
    throw new AuthError(
      "Super Admin (Council Team) access is required for this action.",
      403
    );
  }
  return session;
}

export async function writeAuditLog(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  try {
    const supabase = await createServerSupabaseClient();
    await supabase.from("audit_logs").insert({
      actor_id: params.actorId,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      metadata: params.metadata ?? {},
    });
  } catch {
    // Non-blocking audit log write
  }
}
