import { NextResponse } from "next/server";
import {
  AuthError,
  requireSuperAdminApiSession,
  writeAuditLog,
} from "@/lib/auth/rbac";
import { AdminUserCreateSchema } from "@/lib/cms/validation";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    await requireSuperAdminApiSession();
    const admin = createAdminSupabaseClient();

    const { data, error } = await admin
      .from("admin_profiles")
      .select(
        `
        user_id, email, full_name, role, is_active, created_at,
        admin_team_memberships (
          id, team_id,
          can_read_announcements, can_create_announcements,
          can_read_activities, can_create_activities,
          can_read_private_prayer_requests, can_manage_prayer_corner, can_manage_prayers,
          can_manage_team_members, can_manage_team_groups,
          can_manage_gallery_images, can_manage_gallery_videos,
          can_manage_calendar,
          teams:team_id ( name, slug, team_type )
        )
      `
      )
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ users: data ?? [] });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to load admin accounts." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSuperAdminApiSession();
    const body = await request.json();
    const parsed = AdminUserCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid user payload." },
        { status: 400 }
      );
    }

    const admin = createAdminSupabaseClient();
    const { data: createdAuth, error: authErr } =
      await admin.auth.admin.createUser({
        email: parsed.data.email,
        password: parsed.data.password,
        email_confirm: true,
        user_metadata: {
          full_name: parsed.data.full_name,
        },
      });

    if (authErr || !createdAuth.user) {
      return NextResponse.json(
        { error: authErr?.message ?? "Failed to create Supabase auth user." },
        { status: 400 }
      );
    }

    const userId = createdAuth.user.id;

    const { error: profileErr } = await admin.from("admin_profiles").insert({
      user_id: userId,
      email: parsed.data.email,
      full_name: parsed.data.full_name,
      role: parsed.data.role,
      is_active: true,
      created_by: session.userId,
    });

    if (profileErr) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json({ error: profileErr.message }, { status: 400 });
    }

    if (parsed.data.memberships.length > 0) {
      const membershipRows = parsed.data.memberships.map((m) => ({
        user_id: userId,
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

      const { error: membershipErr } = await admin
        .from("admin_team_memberships")
        .insert(membershipRows);

      if (membershipErr) {
        return NextResponse.json(
          { error: membershipErr.message },
          { status: 400 }
        );
      }
    }

    await writeAuditLog({
      actorId: session.userId,
      action: "admin_user.created",
      entityType: "admin_profiles",
      entityId: userId,
      metadata: {
        email: parsed.data.email,
        role: parsed.data.role,
        teamCount: parsed.data.memberships.length,
      },
    });

    return NextResponse.json({ userId }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to create admin user." },
      { status: 500 }
    );
  }
}
