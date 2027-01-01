"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  AuthError,
  canAccessPrayerModules,
  canAccessTeamModule,
  canReadPrivatePrayerRequests,
  isSuperAdmin,
  requireAdminApiSession,
  requireSuperAdminApiSession,
  writeAuditLog,
} from "@/lib/auth/rbac";
import { getWorkspaceBasePath } from "@/lib/auth/workspaces";
import { CMS_CACHE_TAGS, invalidateCmsTags } from "@/lib/cms/cache";
import { getOfficialMinistryByKey } from "@/lib/cms/ministries";
import { rebalanceOrderInDb } from "@/lib/cms/server-ordering";
import {
  ActivityUpsertSchema,
  AnnouncementUpsertSchema,
  ContactSettingsSchema,
  GalleryUpsertSchema,
  GatheringUpsertSchema,
  MaterialUpsertSchema,
  PrayerCornerSettingsSchema,
  PrayerUpsertSchema,
  slugify,
  TeamGroupUpsertSchema,
  TeamMemberUpsertSchema,
  TeamUpsertSchema,
} from "@/lib/cms/validation";
import { deleteR2AssetById } from "@/lib/r2/quota";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type ActionResult<T = unknown> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

function handleActionError(err: unknown): ActionResult<never> {
  if (err instanceof AuthError) {
    return { ok: false, error: err.message };
  }
  if (err instanceof Error) {
    return { ok: false, error: err.message };
  }
  return { ok: false, error: "Unexpected server error." };
}

function revalidateWorkspaces() {
  revalidatePath("/(admin)", "layout");
}

export async function signOutAction() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ============================================================================
// 1. TEAMS CRUD (Super Admin / Council Only)
// ============================================================================
function computeInitials(fullName: string): string {
  return (
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "JY"
  );
}

async function syncTeamCoordinatorMember(params: {
  admin: ReturnType<typeof createAdminSupabaseClient>;
  teamId: string;
  coordinatorName: string;
  coordinatorPhone: string;
  coordinatorImageId: string | null;
  actorId: string;
}) {
  const {
    admin,
    teamId,
    coordinatorName,
    coordinatorPhone,
    coordinatorImageId,
    actorId,
  } = params;

  const { data: existing } = await admin
    .from("team_members")
    .select("id")
    .eq("team_id", teamId)
    .is("group_id", null)
    .eq("member_tier", "coordinator")
    .order("display_order", { ascending: true })
    .limit(1)
    .maybeSingle();

  const memberPayload = {
    full_name: coordinatorName,
    initials: computeInitials(coordinatorName),
    phone_display: coordinatorPhone || null,
    photo_asset_id: coordinatorImageId,
  };

  if (existing) {
    await admin
      .from("team_members")
      .update(memberPayload)
      .eq("id", existing.id);
  } else {
    const { data: insertedCoord } = await admin
      .from("team_members")
      .insert({
        team_id: teamId,
        group_id: null,
        member_tier: "coordinator",
        role_label: "Coordinator",
        ...memberPayload,
        display_order: 1,
        is_active: true,
        created_by: actorId,
      })
      .select("id")
      .single();

    if (insertedCoord?.id) {
      await rebalanceOrderInDb({
        admin,
        table: "team_members",
        targetId: insertedCoord.id,
        requestedOrder: 1,
        mode: "upsert",
        teamId,
        groupId: null,
      });
    }
  }
}

export async function upsertTeamAction(input: unknown): Promise<ActionResult> {
  try {
    const session = await requireSuperAdminApiSession();
    const parsed = TeamUpsertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid team fields.",
      };
    }

    const admin = createAdminSupabaseClient();
    const officialMinistry =
      parsed.data.team_type === "ministry"
        ? (parsed.data.official_ministry ?? null)
        : null;
    const officialDef = getOfficialMinistryByKey(officialMinistry);
    const slug =
      parsed.data.slug?.trim() ||
      (!parsed.data.id && officialDef ? officialDef.slug : slugify(parsed.data.name));
    const payload = {
      name: parsed.data.name,
      slug,
      workspace_path: getWorkspaceBasePath(slug),
      display_order: parsed.data.display_order,
      team_type: parsed.data.team_type,
      official_ministry: officialMinistry,
      custom_type_label:
        parsed.data.team_type === "other"
          ? parsed.data.custom_type_label?.trim() || null
          : null,
      description: parsed.data.description,
      coordinator_name: parsed.data.coordinator_name,
      coordinator_phone: parsed.data.coordinator_phone,
      coordinator_image_id: parsed.data.coordinator_image_id || null,
      tint_class: parsed.data.tint_class,
      is_active: parsed.data.is_active,
    };

    if (officialMinistry) {
      let dupQuery = admin
        .from("teams")
        .select("id")
        .eq("official_ministry", officialMinistry);
      if (parsed.data.id) {
        dupQuery = dupQuery.neq("id", parsed.data.id);
      }
      const { data: dupRow } = await dupQuery.maybeSingle();
      if (dupRow) {
        return {
          ok: false,
          error: `Already ${officialDef?.label ?? officialMinistry} ministry exists.`,
        };
      }
    }

    if (parsed.data.id) {
      const { error } = await admin
        .from("teams")
        .update(payload)
        .eq("id", parsed.data.id);
      if (error) return { ok: false, error: error.message };
      await rebalanceOrderInDb({
        admin,
        table: "teams",
        targetId: parsed.data.id,
        requestedOrder: payload.display_order,
        mode: "upsert",
      });
      if (payload.team_type === "ministry") {
        await syncTeamCoordinatorMember({
          admin,
          teamId: parsed.data.id,
          coordinatorName: payload.coordinator_name,
          coordinatorPhone: payload.coordinator_phone,
          coordinatorImageId: payload.coordinator_image_id,
          actorId: session.userId,
        });
      }
      await writeAuditLog({
        actorId: session.userId,
        action: "team.updated",
        entityType: "teams",
        entityId: parsed.data.id,
        metadata: { name: payload.name },
      });
    } else {
      const { data, error } = await admin
        .from("teams")
        .insert(payload)
        .select("id")
        .single();
      if (error) return { ok: false, error: error.message };
      await rebalanceOrderInDb({
        admin,
        table: "teams",
        targetId: data.id,
        requestedOrder: payload.display_order,
        mode: "upsert",
      });
      if (payload.team_type === "ministry") {
        await syncTeamCoordinatorMember({
          admin,
          teamId: data.id,
          coordinatorName: payload.coordinator_name,
          coordinatorPhone: payload.coordinator_phone,
          coordinatorImageId: payload.coordinator_image_id,
          actorId: session.userId,
        });
      }
      await writeAuditLog({
        actorId: session.userId,
        action: "team.created",
        entityType: "teams",
        entityId: data.id,
        metadata: { name: payload.name },
      });
    }

    invalidateCmsTags([CMS_CACHE_TAGS.teams]);
    revalidatePath("/");
    revalidatePath("/teams", "layout");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function reorderTeamAction(
  id: string,
  targetOrder: number
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    if (!isSuperAdmin(session)) {
      return { ok: false, error: "Forbidden." };
    }
    const safeOrder = Math.max(1, Math.floor(targetOrder));
    const admin = createAdminSupabaseClient();

    const { data: team } = await admin
      .from("teams")
      .select("id, name")
      .eq("id", id)
      .maybeSingle();

    if (!team) {
      return { ok: false, error: "Team not found." };
    }

    await rebalanceOrderInDb({
      admin,
      table: "teams",
      targetId: id,
      requestedOrder: safeOrder,
      mode: "upsert",
    });

    await writeAuditLog({
      actorId: session.userId,
      action: "team.reordered",
      entityType: "teams",
      entityId: id,
      metadata: { name: team.name, target_order: safeOrder },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.teams]);
    revalidatePath("/");
    revalidatePath("/teams", "layout");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function cleanupOrphanedMediaAction(
  assetId: string
): Promise<ActionResult> {
  try {
    await requireAdminApiSession();
    await deleteR2AssetById(assetId);
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteTeamAction(id: string): Promise<ActionResult> {
  try {
    const session = await requireSuperAdminApiSession();
    const admin = createAdminSupabaseClient();
    const { error } = await admin.from("teams").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    await rebalanceOrderInDb({
      admin,
      table: "teams",
      targetId: id,
      mode: "delete",
    });

    await writeAuditLog({
      actorId: session.userId,
      action: "team.deleted",
      entityType: "teams",
      entityId: id,
    });

    invalidateCmsTags([CMS_CACHE_TAGS.teams]);
    revalidatePath("/");
    revalidatePath("/teams", "layout");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

// ============================================================================
// 1B. TEAM GROUPS & TEAM MEMBERS CRUD (Council or Scoped Team Permissions)
// ============================================================================
export async function upsertTeamGroupAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const parsed = TeamGroupUpsertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid group fields.",
      };
    }

    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, parsed.data.team_id, "team_groups")
    ) {
      return {
        ok: false,
        error: "You do not have permission to create or edit groups for this team.",
      };
    }

    const admin = createAdminSupabaseClient();
    const payload = {
      team_id: parsed.data.team_id,
      display_order: parsed.data.display_order,
      name: parsed.data.name,
      area: parsed.data.area,
      members_count: parsed.data.members_count,
      is_active: parsed.data.is_active,
    };

    if (parsed.data.id) {
      const { data: existingGroup } = await admin
        .from("team_groups")
        .select("team_id")
        .eq("id", parsed.data.id)
        .maybeSingle();

      const { error } = await admin
        .from("team_groups")
        .update(payload)
        .eq("id", parsed.data.id);
      if (error) return { ok: false, error: error.message };

      if (existingGroup && existingGroup.team_id !== payload.team_id) {
        await rebalanceOrderInDb({
          admin,
          table: "team_groups",
          targetId: parsed.data.id,
          mode: "delete",
          teamId: existingGroup.team_id,
        });
      }

      await rebalanceOrderInDb({
        admin,
        table: "team_groups",
        targetId: parsed.data.id,
        requestedOrder: payload.display_order,
        mode: "upsert",
        teamId: payload.team_id,
      });
    } else {
      const { data: insertedGroup, error } = await admin
        .from("team_groups")
        .insert({
          ...payload,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) return { ok: false, error: error.message };

      await rebalanceOrderInDb({
        admin,
        table: "team_groups",
        targetId: insertedGroup.id,
        requestedOrder: payload.display_order,
        mode: "upsert",
        teamId: payload.team_id,
      });
    }

    await writeAuditLog({
      actorId: session.userId,
      action: parsed.data.id ? "team_group.updated" : "team_group.created",
      entityType: "team_groups",
      entityId: parsed.data.id ?? null,
      metadata: { name: payload.name, teamId: payload.team_id },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.teams]);
    revalidatePath("/teams", "layout");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteTeamGroupAction(id: string): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const admin = createAdminSupabaseClient();

    const { data: existing } = await admin
      .from("team_groups")
      .select("team_id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) return { ok: false, error: "Group not found." };
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, existing.team_id, "team_groups")
    ) {
      return { ok: false, error: "Forbidden." };
    }

    const { error } = await admin.from("team_groups").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    await rebalanceOrderInDb({
      admin,
      table: "team_groups",
      targetId: id,
      mode: "delete",
      teamId: existing.team_id,
    });

    invalidateCmsTags([CMS_CACHE_TAGS.teams]);
    revalidatePath("/teams", "layout");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function upsertTeamMemberAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const parsed = TeamMemberUpsertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid member fields.",
      };
    }

    const hasGroupPerm =
      Boolean(parsed.data.group_id) &&
      canAccessTeamModule(session, parsed.data.team_id, "team_groups");
    const hasMemberPerm = canAccessTeamModule(
      session,
      parsed.data.team_id,
      "team_members"
    );

    if (!isSuperAdmin(session) && !hasMemberPerm && !hasGroupPerm) {
      return {
        ok: false,
        error: "You do not have permission to manage members for this team.",
      };
    }

    const initials =
      parsed.data.initials?.trim() || computeInitials(parsed.data.full_name);

    const admin = createAdminSupabaseClient();
    const resolvedGroupId = parsed.data.group_id || null;

    let resolvedOrder = parsed.data.display_order;
    let existingMemberScope: { team_id: string; group_id: string | null } | null =
      null;

    if (parsed.data.id) {
      const { data: prev } = await admin
        .from("team_members")
        .select("team_id, group_id, display_order")
        .eq("id", parsed.data.id)
        .maybeSingle();
      if (prev) {
        existingMemberScope = {
          team_id: prev.team_id,
          group_id: prev.group_id ?? null,
        };
        if (resolvedOrder === undefined) {
          resolvedOrder = prev.display_order;
        }
      }
    }

    const basePayload = {
      team_id: parsed.data.team_id,
      group_id: resolvedGroupId,
      member_tier: parsed.data.member_tier,
      role_label: parsed.data.role_label,
      full_name: parsed.data.full_name,
      initials,
      phone_display: parsed.data.phone_display || null,
      photo_asset_id: parsed.data.photo_asset_id || null,
      note: parsed.data.note || null,
      ...(resolvedOrder !== undefined ? { display_order: resolvedOrder } : {}),
      is_active: parsed.data.is_active,
    };

    if (parsed.data.id) {
      const { error } = await admin
        .from("team_members")
        .update(basePayload)
        .eq("id", parsed.data.id);
      if (error) return { ok: false, error: error.message };

      if (
        existingMemberScope &&
        (existingMemberScope.team_id !== basePayload.team_id ||
          existingMemberScope.group_id !== basePayload.group_id)
      ) {
        await rebalanceOrderInDb({
          admin,
          table: "team_members",
          targetId: parsed.data.id,
          mode: "delete",
          teamId: existingMemberScope.team_id,
          groupId: existingMemberScope.group_id,
        });
      }

      await rebalanceOrderInDb({
        admin,
        table: "team_members",
        targetId: parsed.data.id,
        requestedOrder: resolvedOrder ?? null,
        mode: "upsert",
        teamId: basePayload.team_id,
        groupId: basePayload.group_id,
      });
    } else {
      const { data: insertedMember, error } = await admin
        .from("team_members")
        .insert({
          ...basePayload,
          display_order: resolvedOrder ?? 1,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) return { ok: false, error: error.message };

      await rebalanceOrderInDb({
        admin,
        table: "team_members",
        targetId: insertedMember.id,
        requestedOrder: resolvedOrder ?? null,
        mode: "upsert",
        teamId: basePayload.team_id,
        groupId: basePayload.group_id,
      });
    }

    await writeAuditLog({
      actorId: session.userId,
      action: parsed.data.id ? "team_member.updated" : "team_member.created",
      entityType: "team_members",
      entityId: parsed.data.id ?? null,
      metadata: { fullName: basePayload.full_name, teamId: basePayload.team_id },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.teams]);
    revalidatePath("/teams", "layout");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteTeamMemberAction(id: string): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const admin = createAdminSupabaseClient();

    const { data: existing } = await admin
      .from("team_members")
      .select("team_id, group_id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) return { ok: false, error: "Member not found." };

    const canDelete =
      isSuperAdmin(session) ||
      canAccessTeamModule(session, existing.team_id, "team_members") ||
      (Boolean(existing.group_id) &&
        canAccessTeamModule(session, existing.team_id, "team_groups"));

    if (!canDelete) return { ok: false, error: "Forbidden." };

    const { error } = await admin.from("team_members").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    await rebalanceOrderInDb({
      admin,
      table: "team_members",
      targetId: id,
      mode: "delete",
      teamId: existing.team_id,
      groupId: existing.group_id ?? null,
    });

    invalidateCmsTags([CMS_CACHE_TAGS.teams]);
    revalidatePath("/teams", "layout");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

// ============================================================================
// 2. GATHERING CALENDAR CRUD
// ============================================================================
export async function upsertGatheringAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const parsed = GatheringUpsertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid gathering fields.",
      };
    }

    const teamId = parsed.data.team_id || null;
    const groupId = teamId ? parsed.data.group_id || null : null;
    if (!isSuperAdmin(session) && !canAccessTeamModule(session, teamId, "calendar")) {
      return {
        ok: false,
        error: "You do not have permission to manage gatherings for this team.",
      };
    }

    const admin = createAdminSupabaseClient();

    if (teamId) {
      const { data: teamExists } = await admin
        .from("teams")
        .select("id")
        .eq("id", teamId)
        .maybeSingle();
      if (!teamExists) {
        return { ok: false, error: "Selected ministry / team does not exist." };
      }

      if (groupId) {
        const { data: groupMatch } = await admin
          .from("team_groups")
          .select("id")
          .eq("id", groupId)
          .eq("team_id", teamId)
          .maybeSingle();
        if (!groupMatch) {
          return {
            ok: false,
            error: "Selected sub-team does not belong to the chosen ministry / team.",
          };
        }
      }
    }

    const payload = {
      title: parsed.data.title,
      recurrence_type: parsed.data.recurrence_type,
      day_of_week:
        parsed.data.recurrence_type === "recurring"
          ? parsed.data.day_of_week ?? 0
          : null,
      specific_date:
        parsed.data.recurrence_type === "dedicated"
          ? parsed.data.specific_date || null
          : null,
      from_time: parsed.data.from_time,
      to_time: parsed.data.to_time,
      location_name: parsed.data.location_name,
      directions_query: parsed.data.directions_query || null,
      team_id: teamId,
      group_id: groupId,
      conducted_by: parsed.data.conducted_by,
      contact_person_name: parsed.data.contact_person_name,
      contact_phone: parsed.data.contact_phone,
      special_note: parsed.data.special_note || null,
      cancelled_note: parsed.data.cancelled_note || null,
      is_featured: parsed.data.is_featured,
      is_published: parsed.data.is_published,
    };

    if (parsed.data.id) {
      if (!isSuperAdmin(session)) {
        const { data: existing } = await admin
          .from("gatherings")
          .select("team_id")
          .eq("id", parsed.data.id)
          .maybeSingle();
        if (!canAccessTeamModule(session, existing?.team_id, "calendar")) {
          return { ok: false, error: "Forbidden for this team's gathering." };
        }
      }

      const { error } = await admin
        .from("gatherings")
        .update(payload)
        .eq("id", parsed.data.id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await admin.from("gatherings").insert({
        ...payload,
        created_by: session.userId,
      });
      if (error) return { ok: false, error: error.message };
    }

    await writeAuditLog({
      actorId: session.userId,
      action: parsed.data.id ? "gathering.updated" : "gathering.created",
      entityType: "gatherings",
      entityId: parsed.data.id ?? null,
      metadata: { title: payload.title },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.gatherings]);
    revalidatePath("/");
    revalidatePath("/calendar");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteGatheringAction(id: string): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const admin = createAdminSupabaseClient();

    if (!isSuperAdmin(session)) {
      const { data: existing } = await admin
        .from("gatherings")
        .select("team_id")
        .eq("id", id)
        .maybeSingle();
      if (!canAccessTeamModule(session, existing?.team_id, "calendar")) {
        return { ok: false, error: "Forbidden." };
      }
    }

    const { error } = await admin.from("gatherings").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    await writeAuditLog({
      actorId: session.userId,
      action: "gathering.deleted",
      entityType: "gatherings",
      entityId: id,
    });

    invalidateCmsTags([CMS_CACHE_TAGS.gatherings]);
    revalidatePath("/");
    revalidatePath("/calendar");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

// ============================================================================
// 3. PRAYER CORNER (Council + Intercession Team Only)
// ============================================================================
export async function updatePrayerCornerSettingsAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    if (!canAccessPrayerModules(session, "prayer_corner")) {
      return {
        ok: false,
        error: "Only Council Super Admins and Intercession Team can edit Prayer Corner settings.",
      };
    }

    const parsed = PrayerCornerSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid Prayer Corner settings." };
    }

    const admin = createAdminSupabaseClient();
    const updatePayload: {
      rosary_counter_enabled: boolean;
      rosary_global_count?: number;
      updated_by: string;
      updated_at: string;
    } = {
      rosary_counter_enabled: parsed.data.rosary_counter_enabled,
      updated_by: session.userId,
      updated_at: new Date().toISOString(),
    };
    if (parsed.data.rosary_global_count !== undefined) {
      updatePayload.rosary_global_count = parsed.data.rosary_global_count;
    }

    const { error } = await admin
      .from("prayer_corner_settings")
      .update(updatePayload)
      .eq("id", 1);

    if (error) return { ok: false, error: error.message };

    await writeAuditLog({
      actorId: session.userId,
      action: "prayer_corner_settings.updated",
      entityType: "prayer_corner_settings",
      entityId: "1",
      metadata: parsed.data,
    });

    invalidateCmsTags([CMS_CACHE_TAGS.prayerCorner]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function togglePrayerRequestApprovalAction(
  id: string,
  isApproved: boolean
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    if (!canAccessPrayerModules(session, "prayer_corner")) {
      return { ok: false, error: "Council or Intercession Team access required." };
    }

    const admin = createAdminSupabaseClient();
    const { error } = await admin
      .from("prayer_requests")
      .update({ is_approved: isApproved })
      .eq("id", id);

    if (error) return { ok: false, error: error.message };

    invalidateCmsTags([CMS_CACHE_TAGS.prayerCorner]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function prayForPrivateRequestAction(
  id: string
): Promise<ActionResult<{ prayed_count: number }>> {
  try {
    const session = await requireAdminApiSession();
    if (!canReadPrivatePrayerRequests(session)) {
      return {
        ok: false,
        error: "Permission to read and pray for private prayer requests is required.",
      };
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.rpc("increment_prayer_amen", {
      p_request_id: id,
    });
    if (error) return { ok: false, error: error.message };

    revalidateWorkspaces();
    return { ok: true, data: { prayed_count: Number(data ?? 0) } };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deletePrayerRequestAction(
  id: string
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    if (!canAccessPrayerModules(session, "prayer_corner")) {
      return { ok: false, error: "Council or Intercession Team access required." };
    }

    const admin = createAdminSupabaseClient();
    const { error } = await admin.from("prayer_requests").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    invalidateCmsTags([CMS_CACHE_TAGS.prayerCorner]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

// ============================================================================
// 4. PRAYERS CRUD (Council + Intercession Team Only)
// ============================================================================
export async function upsertPrayerAction(input: unknown): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    if (!canAccessPrayerModules(session, "prayers")) {
      return {
        ok: false,
        error: "Only Council Super Admins and Intercession Team can manage Prayers.",
      };
    }

    const parsed = PrayerUpsertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid prayer payload.",
      };
    }

    const admin = createAdminSupabaseClient();
    const slug = parsed.data.slug?.trim() || slugify(parsed.data.prayer_name);
    const payload = {
      prayer_name: parsed.data.prayer_name,
      slug,
      display_order: parsed.data.display_order,
      content_format: parsed.data.content_format,
      prayer_content:
        parsed.data.content_format === "gdrive_link"
          ? null
          : parsed.data.prayer_content?.trim() || null,
      gdrive_url:
        parsed.data.content_format === "gdrive_link"
          ? parsed.data.gdrive_url?.trim() || null
          : parsed.data.gdrive_url?.trim() || null,
      excerpt: parsed.data.excerpt,
      is_published: parsed.data.is_published,
    };

    if (parsed.data.id) {
      const { error } = await admin
        .from("prayers")
        .update(payload)
        .eq("id", parsed.data.id);
      if (error) return { ok: false, error: error.message };
      await rebalanceOrderInDb({
        admin,
        table: "prayers",
        targetId: parsed.data.id,
        requestedOrder: payload.display_order,
        mode: "upsert",
      });
    } else {
      const { data: insertedPrayer, error } = await admin
        .from("prayers")
        .insert({
          ...payload,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) return { ok: false, error: error.message };
      await rebalanceOrderInDb({
        admin,
        table: "prayers",
        targetId: insertedPrayer.id,
        requestedOrder: payload.display_order,
        mode: "upsert",
      });
    }

    await writeAuditLog({
      actorId: session.userId,
      action: parsed.data.id ? "prayer.updated" : "prayer.created",
      entityType: "prayers",
      entityId: parsed.data.id ?? null,
      metadata: { prayerName: payload.prayer_name },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.prayers]);
    revalidatePath("/");
    revalidatePath("/prayers");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deletePrayerAction(id: string): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    if (!canAccessPrayerModules(session, "prayers")) {
      return { ok: false, error: "Council or Intercession Team access required." };
    }

    const admin = createAdminSupabaseClient();
    const { error } = await admin.from("prayers").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    await rebalanceOrderInDb({
      admin,
      table: "prayers",
      targetId: id,
      mode: "delete",
    });

    invalidateCmsTags([CMS_CACHE_TAGS.prayers]);
    revalidatePath("/");
    revalidatePath("/prayers");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

// ============================================================================
// 4B. MATERIALS CRUD (Council + Intercession Team Only)
// ============================================================================
export async function upsertMaterialAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    if (!canAccessPrayerModules(session, "prayers")) {
      return {
        ok: false,
        error:
          "Only Council Super Admins and Intercession Team can manage Materials.",
      };
    }

    const parsed = MaterialUpsertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid material payload.",
      };
    }

    const admin = createAdminSupabaseClient();
    const slug = parsed.data.slug?.trim() || slugify(parsed.data.title);
    const format = parsed.data.content_format;
    const payload = {
      title: parsed.data.title,
      slug,
      display_order: parsed.data.display_order,
      content_format: format,
      content:
        format === "markdown" || format === "plain_text"
          ? parsed.data.content?.trim() || null
          : null,
      gdrive_url: parsed.data.gdrive_url?.trim() || null,
      file_asset_id:
        format === "file_upload" ? parsed.data.file_asset_id || null : null,
      excerpt: parsed.data.excerpt,
      is_published: parsed.data.is_published,
    };

    if (parsed.data.id) {
      const { error } = await admin
        .from("materials")
        .update(payload)
        .eq("id", parsed.data.id);
      if (error) return { ok: false, error: error.message };
      await rebalanceOrderInDb({
        admin,
        table: "materials",
        targetId: parsed.data.id,
        requestedOrder: payload.display_order,
        mode: "upsert",
      });
    } else {
      const { data: insertedMaterial, error } = await admin
        .from("materials")
        .insert({
          ...payload,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) return { ok: false, error: error.message };
      await rebalanceOrderInDb({
        admin,
        table: "materials",
        targetId: insertedMaterial.id,
        requestedOrder: payload.display_order,
        mode: "upsert",
      });
    }

    await writeAuditLog({
      actorId: session.userId,
      action: parsed.data.id ? "material.updated" : "material.created",
      entityType: "materials",
      entityId: parsed.data.id ?? null,
      metadata: { title: payload.title },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.materials]);
    revalidatePath("/");
    revalidatePath("/materials");
    revalidatePath("/prayers");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteMaterialAction(id: string): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    if (!canAccessPrayerModules(session, "prayers")) {
      return { ok: false, error: "Council or Intercession Team access required." };
    }

    const admin = createAdminSupabaseClient();
    const { data: existing } = await admin
      .from("materials")
      .select("file_asset_id")
      .eq("id", id)
      .maybeSingle();

    const { error } = await admin.from("materials").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    if (existing?.file_asset_id) {
      await deleteR2AssetById(existing.file_asset_id);
    }

    await rebalanceOrderInDb({
      admin,
      table: "materials",
      targetId: id,
      mode: "delete",
    });

    invalidateCmsTags([CMS_CACHE_TAGS.materials]);
    revalidatePath("/");
    revalidatePath("/materials");
    revalidatePath("/prayers");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

// ============================================================================
// 5. GALLERY & VIDEO MANAGEMENT CRUD
// ============================================================================
export async function upsertGalleryItemAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const parsed = GalleryUpsertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid gallery payload.",
      };
    }

    const teamId = parsed.data.team_id || null;
    const requiredGalleryModule =
      parsed.data.media_type === "photo" ? "gallery_images" : "gallery_videos";
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, teamId, requiredGalleryModule)
    ) {
      return {
        ok: false,
        error: `You do not have permission to manage gallery ${parsed.data.media_type}s for this team.`,
      };
    }

    const admin = createAdminSupabaseClient();
    const payload = {
      media_type: parsed.data.media_type,
      title: parsed.data.title,
      caption: parsed.data.caption || null,
      alt_text: parsed.data.alt_text || parsed.data.title,
      media_asset_id:
        parsed.data.media_type === "photo"
          ? parsed.data.media_asset_id || null
          : null,
      external_folder_url:
        parsed.data.media_type === "photo"
          ? parsed.data.external_folder_url?.trim() || null
          : null,
      instagram_video_url:
        parsed.data.media_type === "video"
          ? parsed.data.instagram_video_url?.trim() || null
          : null,
      team_id: teamId,
      captured_date:
        parsed.data.captured_date || new Date().toISOString().slice(0, 10),
      display_order: parsed.data.display_order ?? 1,
      is_published: parsed.data.is_published,
    };

    if (parsed.data.id) {
      const { error } = await admin
        .from("gallery_items")
        .update(
          parsed.data.display_order !== undefined
            ? payload
            : {
                media_type: payload.media_type,
                title: payload.title,
                caption: payload.caption,
                alt_text: payload.alt_text,
                media_asset_id: payload.media_asset_id,
                external_folder_url: payload.external_folder_url,
                instagram_video_url: payload.instagram_video_url,
                team_id: payload.team_id,
                captured_date: payload.captured_date,
                is_published: payload.is_published,
              }
        )
        .eq("id", parsed.data.id);
      if (error) return { ok: false, error: error.message };
      if (parsed.data.display_order !== undefined) {
        await rebalanceOrderInDb({
          admin,
          table: "gallery_items",
          targetId: parsed.data.id,
          requestedOrder: parsed.data.display_order,
          mode: "upsert",
        });
      }
    } else {
      const { data: insertedItem, error } = await admin
        .from("gallery_items")
        .insert({
          ...payload,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) return { ok: false, error: error.message };
      await rebalanceOrderInDb({
        admin,
        table: "gallery_items",
        targetId: insertedItem.id,
        requestedOrder: parsed.data.display_order ?? null,
        mode: "upsert",
      });
    }

    await writeAuditLog({
      actorId: session.userId,
      action: parsed.data.id ? "gallery.updated" : "gallery.created",
      entityType: "gallery_items",
      entityId: parsed.data.id ?? null,
      metadata: { mediaType: payload.media_type, title: payload.title },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.gallery]);
    revalidatePath("/gallery");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function reorderGalleryItemAction(
  id: string,
  targetOrder: number
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const safeOrder = Math.max(1, Math.floor(targetOrder));
    const admin = createAdminSupabaseClient();

    const { data: item } = await admin
      .from("gallery_items")
      .select("id, team_id, media_type")
      .eq("id", id)
      .maybeSingle();

    if (!item) return { ok: false, error: "Gallery item not found." };

    const requiredModule =
      item.media_type === "photo" ? "gallery_images" : "gallery_videos";
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, item.team_id, requiredModule)
    ) {
      return { ok: false, error: "Forbidden." };
    }

    await rebalanceOrderInDb({
      admin,
      table: "gallery_items",
      targetId: id,
      requestedOrder: safeOrder,
      mode: "upsert",
    });

    await writeAuditLog({
      actorId: session.userId,
      action: "gallery.reordered",
      entityType: "gallery_items",
      entityId: id,
      metadata: { targetOrder: safeOrder },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.gallery]);
    revalidatePath("/gallery");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function toggleGalleryItemPublishedAction(
  id: string,
  isPublished: boolean
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const admin = createAdminSupabaseClient();

    const { data: item } = await admin
      .from("gallery_items")
      .select("id, team_id, media_type, title")
      .eq("id", id)
      .maybeSingle();

    if (!item) return { ok: false, error: "Gallery item not found." };

    const requiredModule =
      item.media_type === "photo" ? "gallery_images" : "gallery_videos";
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, item.team_id, requiredModule)
    ) {
      return { ok: false, error: "Forbidden." };
    }

    const { error } = await admin
      .from("gallery_items")
      .update({ is_published: isPublished })
      .eq("id", id);
    if (error) return { ok: false, error: error.message };

    await writeAuditLog({
      actorId: session.userId,
      action: isPublished ? "gallery.published" : "gallery.unpublished",
      entityType: "gallery_items",
      entityId: id,
      metadata: { title: item.title },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.gallery]);
    revalidatePath("/gallery");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteGalleryItemAction(
  id: string,
  alsoDeleteR2Asset = true
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const admin = createAdminSupabaseClient();

    const { data: item } = await admin
      .from("gallery_items")
      .select("id, team_id, media_asset_id, media_type")
      .eq("id", id)
      .maybeSingle();

    if (!item) return { ok: false, error: "Gallery item not found." };

    const requiredModule =
      item.media_type === "photo" ? "gallery_images" : "gallery_videos";
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, item.team_id, requiredModule)
    ) {
      return { ok: false, error: "Forbidden." };
    }

    const { error } = await admin.from("gallery_items").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    await rebalanceOrderInDb({
      admin,
      table: "gallery_items",
      targetId: id,
      mode: "delete",
    });

    if (alsoDeleteR2Asset && item.media_asset_id) {
      try {
        await deleteR2AssetById(item.media_asset_id);
      } catch {
        // Non-fatal if asset was shared or already removed
      }
    }

    invalidateCmsTags([CMS_CACHE_TAGS.gallery]);
    revalidatePath("/gallery");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

// ============================================================================
// 6. ACTIVITIES & ANNOUNCEMENTS CRUD
// ============================================================================
export async function upsertActivityAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const parsed = ActivityUpsertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid activity payload.",
      };
    }

    const teamId = parsed.data.team_id || null;
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, teamId, "activities_create")
    ) {
      return {
        ok: false,
        error:
          "You only have read access or lack create permission for activities in this team.",
      };
    }

    const admin = createAdminSupabaseClient();
    const slug = parsed.data.slug?.trim() || slugify(parsed.data.title);
    const payload = {
      title: parsed.data.title,
      slug,
      activity_date: parsed.data.activity_date,
      cover_image_id: parsed.data.cover_image_id || null,
      fallback_image_url: parsed.data.fallback_image_url || null,
      image_alt: parsed.data.image_alt,
      summary: parsed.data.summary,
      description: parsed.data.description,
      team_id: teamId,
      is_published: parsed.data.is_published,
    };

    if (parsed.data.id) {
      const { error } = await admin
        .from("activities")
        .update(
          parsed.data.display_order !== undefined
            ? { ...payload, display_order: parsed.data.display_order }
            : payload
        )
        .eq("id", parsed.data.id);
      if (error) return { ok: false, error: error.message };
      if (parsed.data.display_order !== undefined) {
        await rebalanceOrderInDb({
          admin,
          table: "activities",
          targetId: parsed.data.id,
          requestedOrder: parsed.data.display_order,
          mode: "upsert",
        });
      }
    } else {
      const { data: insertedAct, error } = await admin
        .from("activities")
        .insert({
          ...payload,
          display_order: parsed.data.display_order ?? 1,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) return { ok: false, error: error.message };
      await rebalanceOrderInDb({
        admin,
        table: "activities",
        targetId: insertedAct.id,
        requestedOrder: parsed.data.display_order ?? null,
        mode: "upsert",
      });
    }

    await writeAuditLog({
      actorId: session.userId,
      action: parsed.data.id ? "activity.updated" : "activity.created",
      entityType: "activities",
      entityId: parsed.data.id ?? null,
      metadata: { title: payload.title },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.activities]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteActivityAction(id: string): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const admin = createAdminSupabaseClient();

    const { data: item } = await admin
      .from("activities")
      .select("team_id")
      .eq("id", id)
      .maybeSingle();

    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, item?.team_id, "activities_create")
    ) {
      return { ok: false, error: "Forbidden." };
    }

    const { error } = await admin.from("activities").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    await rebalanceOrderInDb({
      admin,
      table: "activities",
      targetId: id,
      mode: "delete",
    });

    invalidateCmsTags([CMS_CACHE_TAGS.activities]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function reorderActivityAction(
  id: string,
  targetOrder: number
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const safeOrder = Math.max(1, Math.floor(targetOrder));
    const admin = createAdminSupabaseClient();

    const { data: item } = await admin
      .from("activities")
      .select("id, team_id")
      .eq("id", id)
      .maybeSingle();

    if (!item) return { ok: false, error: "Activity not found." };
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, item.team_id, "activities_create")
    ) {
      return { ok: false, error: "Forbidden." };
    }

    await rebalanceOrderInDb({
      admin,
      table: "activities",
      targetId: id,
      requestedOrder: safeOrder,
      mode: "upsert",
    });

    invalidateCmsTags([CMS_CACHE_TAGS.activities]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function toggleActivityPublishedAction(
  id: string,
  isPublished: boolean
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const admin = createAdminSupabaseClient();

    const { data: item } = await admin
      .from("activities")
      .select("id, team_id")
      .eq("id", id)
      .maybeSingle();

    if (!item) return { ok: false, error: "Activity not found." };
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, item.team_id, "activities_create")
    ) {
      return { ok: false, error: "Forbidden." };
    }

    const { error } = await admin
      .from("activities")
      .update({ is_published: isPublished })
      .eq("id", id);
    if (error) return { ok: false, error: error.message };

    invalidateCmsTags([CMS_CACHE_TAGS.activities]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function upsertAnnouncementAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const parsed = AnnouncementUpsertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid announcement payload.",
      };
    }

    const teamId = parsed.data.team_id || null;
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, teamId, "announcements_create")
    ) {
      return {
        ok: false,
        error:
          "You only have read access or lack create permission for announcements in this team.",
      };
    }

    const admin = createAdminSupabaseClient();
    const payload = {
      title: parsed.data.title,
      announced_date: parsed.data.announced_date,
      description: parsed.data.description,
      is_new: parsed.data.is_new,
      team_id: teamId,
      is_published: parsed.data.is_published,
    };

    if (parsed.data.id) {
      const { error } = await admin
        .from("announcements")
        .update(
          parsed.data.display_order !== undefined
            ? { ...payload, display_order: parsed.data.display_order }
            : payload
        )
        .eq("id", parsed.data.id);
      if (error) return { ok: false, error: error.message };
      if (parsed.data.display_order !== undefined) {
        await rebalanceOrderInDb({
          admin,
          table: "announcements",
          targetId: parsed.data.id,
          requestedOrder: parsed.data.display_order,
          mode: "upsert",
        });
      }
    } else {
      const { data: insertedAnn, error } = await admin
        .from("announcements")
        .insert({
          ...payload,
          display_order: parsed.data.display_order ?? 1,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) return { ok: false, error: error.message };
      await rebalanceOrderInDb({
        admin,
        table: "announcements",
        targetId: insertedAnn.id,
        requestedOrder: parsed.data.display_order ?? null,
        mode: "upsert",
      });
    }

    await writeAuditLog({
      actorId: session.userId,
      action: parsed.data.id ? "announcement.updated" : "announcement.created",
      entityType: "announcements",
      entityId: parsed.data.id ?? null,
      metadata: { title: payload.title },
    });

    invalidateCmsTags([CMS_CACHE_TAGS.announcements]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteAnnouncementAction(
  id: string
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const admin = createAdminSupabaseClient();

    const { data: item } = await admin
      .from("announcements")
      .select("team_id")
      .eq("id", id)
      .maybeSingle();

    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, item?.team_id, "announcements_create")
    ) {
      return { ok: false, error: "Forbidden." };
    }

    const { error } = await admin.from("announcements").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    await rebalanceOrderInDb({
      admin,
      table: "announcements",
      targetId: id,
      mode: "delete",
    });

    invalidateCmsTags([CMS_CACHE_TAGS.announcements]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function reorderAnnouncementAction(
  id: string,
  targetOrder: number
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const safeOrder = Math.max(1, Math.floor(targetOrder));
    const admin = createAdminSupabaseClient();

    const { data: item } = await admin
      .from("announcements")
      .select("id, team_id")
      .eq("id", id)
      .maybeSingle();

    if (!item) return { ok: false, error: "Announcement not found." };
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, item.team_id, "announcements_create")
    ) {
      return { ok: false, error: "Forbidden." };
    }

    await rebalanceOrderInDb({
      admin,
      table: "announcements",
      targetId: id,
      requestedOrder: safeOrder,
      mode: "upsert",
    });

    invalidateCmsTags([CMS_CACHE_TAGS.announcements]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function toggleAnnouncementPublishedAction(
  id: string,
  isPublished: boolean
): Promise<ActionResult> {
  try {
    const session = await requireAdminApiSession();
    const admin = createAdminSupabaseClient();

    const { data: item } = await admin
      .from("announcements")
      .select("id, team_id")
      .eq("id", id)
      .maybeSingle();

    if (!item) return { ok: false, error: "Announcement not found." };
    if (
      !isSuperAdmin(session) &&
      !canAccessTeamModule(session, item.team_id, "announcements_create")
    ) {
      return { ok: false, error: "Forbidden." };
    }

    const { error } = await admin
      .from("announcements")
      .update({ is_published: isPublished })
      .eq("id", id);
    if (error) return { ok: false, error: error.message };

    invalidateCmsTags([CMS_CACHE_TAGS.announcements]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

// ============================================================================
// CONTACT MESSAGES (Council Super Admin Only)
// ============================================================================
export async function toggleContactMessageContactedAction(
  id: string,
  contacted: boolean
): Promise<ActionResult> {
  try {
    const session = await requireSuperAdminApiSession();
    const admin = createAdminSupabaseClient();

    const { error } = await admin
      .from("contact_messages")
      .update({
        contacted,
        status: contacted ? "read" : "new",
        contacted_at: contacted ? new Date().toISOString() : null,
        contacted_by: contacted ? session.userId : null,
      })
      .eq("id", id);

    if (error) return { ok: false, error: error.message };

    await writeAuditLog({
      actorId: session.userId,
      action: contacted
        ? "contact_message.marked_contacted"
        : "contact_message.marked_uncontacted",
      entityType: "contact_messages",
      entityId: id,
    });

    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteContactMessageAction(
  id: string
): Promise<ActionResult> {
  try {
    const session = await requireSuperAdminApiSession();
    const admin = createAdminSupabaseClient();
    const { error } = await admin
      .from("contact_messages")
      .delete()
      .eq("id", id);

    if (error) return { ok: false, error: error.message };

    await writeAuditLog({
      actorId: session.userId,
      action: "contact_message.deleted",
      entityType: "contact_messages",
      entityId: id,
    });

    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function updateContactSettingsAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const session = await requireSuperAdminApiSession();
    const parsed = ContactSettingsSchema.safeParse(input);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return {
        ok: false,
        error: firstIssue?.message ?? "Please check the contact directory fields.",
      };
    }

    const admin = createAdminSupabaseClient();
    const v = parsed.data;

    const { error } = await admin.from("contact_settings").upsert(
      {
        id: true,
        general_email: v.general_email,
        general_note: v.general_note,
        director_label: v.director_label,
        director_name: v.director_name,
        director_subtitle: v.director_subtitle,
        director_phone: v.director_phone,
        director_email: v.director_email,
        director_photo_asset_id: v.director_photo_asset_id ?? null,
        coordinator_label: v.coordinator_label,
        coordinator_name: v.coordinator_name,
        coordinator_subtitle: v.coordinator_subtitle,
        coordinator_phone: v.coordinator_phone,
        coordinator_email: v.coordinator_email,
        coordinator_photo_asset_id: v.coordinator_photo_asset_id ?? null,
        instagram_url: v.instagram_url || null,
        youtube_url: v.youtube_url || null,
        facebook_url: v.facebook_url || null,
        whatsapp_url: v.whatsapp_url || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (error) return { ok: false, error: error.message };

    await writeAuditLog({
      actorId: session.userId,
      action: "contact_settings.updated",
      entityType: "contact_settings",
      entityId: "singleton",
    });

    invalidateCmsTags([CMS_CACHE_TAGS.contactSettings]);
    revalidatePath("/");
    revalidateWorkspaces();
    return { ok: true };
  } catch (err) {
    return handleActionError(err);
  }
}
