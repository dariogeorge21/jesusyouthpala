import { NextResponse } from "next/server";
import {
  AuthError,
  isSuperAdmin,
  requireAdminApiSession,
  writeAuditLog,
} from "@/lib/auth/rbac";
import { CMS_CACHE_TAGS, invalidateCmsTags } from "@/lib/cms/cache";
import { deleteR2AssetById, fetchR2QuotaStatus, R2QuotaError } from "@/lib/r2/quota";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdminApiSession();
    const { id } = await context.params;

    const supabase = await createServerSupabaseClient();
    const { data: asset } = await supabase
      .from("media_assets")
      .select("id, uploaded_by")
      .eq("id", id)
      .maybeSingle();

    if (!asset) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    if (!isSuperAdmin(session) && asset.uploaded_by !== session.userId) {
      return NextResponse.json(
        { error: "Only Super Admins or the uploader can delete this photo." },
        { status: 403 }
      );
    }

    const deleted = await deleteR2AssetById(id);
    await writeAuditLog({
      actorId: session.userId,
      action: "media.deleted",
      entityType: "media_assets",
      entityId: id,
      metadata: { r2Key: deleted.r2_key, freedBytes: deleted.size_bytes },
    });

    invalidateCmsTags([
      CMS_CACHE_TAGS.teams,
      CMS_CACHE_TAGS.activities,
      CMS_CACHE_TAGS.gallery,
    ]);

    const quota = await fetchR2QuotaStatus();
    return NextResponse.json({ deletedId: id, quota });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof R2QuotaError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to delete media asset." },
      { status: 500 }
    );
  }
}
