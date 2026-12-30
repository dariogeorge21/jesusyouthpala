import { NextResponse } from "next/server";
import {
  AuthError,
  requireSuperAdminApiSession,
  writeAuditLog,
} from "@/lib/auth/rbac";
import { AdminUserUpdateSchema } from "@/lib/cms/validation";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSuperAdminApiSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = AdminUserUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
        { status: 400 }
      );
    }

    if (id === session.userId && parsed.data.is_active === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own active Super Admin account." },
        { status: 400 }
      );
    }

    const admin = createAdminSupabaseClient();

    const profileUpdates: Record<string, unknown> = {};
    if (parsed.data.full_name !== undefined) {
      profileUpdates.full_name = parsed.data.full_name;
    }
    if (parsed.data.role !== undefined) {
      profileUpdates.role = parsed.data.role;
    }
    if (parsed.data.is_active !== undefined) {
      profileUpdates.is_active = parsed.data.is_active;
    }

    if (Object.keys(profileUpdates).length > 0) {
      const { error: updateErr } = await admin
        .from("admin_profiles")
        .update(profileUpdates)
        .eq("user_id", id);

      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 400 });
      }
    }

    if (parsed.data.memberships !== undefined) {
      const { error: delErr } = await admin
        .from("admin_team_memberships")
        .delete()
        .eq("user_id", id);

      if (delErr) {
        return NextResponse.json({ error: delErr.message }, { status: 400 });
      }

      if (parsed.data.memberships.length > 0) {
        const rows = parsed.data.memberships.map((m) => ({
          user_id: id,
          team_id: m.team_id,
          can_read_announcements: m.can_read_announcements,
          can_create_announcements: m.can_create_announcements,
          can_read_activities: m.can_read_activities,
          can_create_activities: m.can_create_activities,
          can_read_private_prayer_requests: m.can_read_private_prayer_requests,
          can_manage_prayer_corner: m.can_manage_prayer_corner,
          can_manage_prayers: m.can_manage_prayers,
          can_manage_team_members: m.can_manage_team_members,
          can_manage_team_groups: m.can_manage_team_groups,
          can_manage_gallery_images: m.can_manage_gallery_images,
          can_manage_gallery_videos: m.can_manage_gallery_videos,
          can_manage_calendar: m.can_manage_calendar,
        }));

        const { error: insErr } = await admin
          .from("admin_team_memberships")
          .insert(rows);

        if (insErr) {
          return NextResponse.json({ error: insErr.message }, { status: 400 });
        }
      }
    }

    await writeAuditLog({
      actorId: session.userId,
      action: "admin_user.updated",
      entityType: "admin_profiles",
      entityId: id,
      metadata: parsed.data,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update admin permissions." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSuperAdminApiSession();
    const { id } = await context.params;

    if (id === session.userId) {
      return NextResponse.json(
        { error: "You cannot delete your own active account." },
        { status: 400 }
      );
    }

    const admin = createAdminSupabaseClient();
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await writeAuditLog({
      actorId: session.userId,
      action: "admin_user.deleted",
      entityType: "admin_profiles",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to remove admin user." },
      { status: 500 }
    );
  }
}
