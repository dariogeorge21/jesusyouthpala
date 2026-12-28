import { NextResponse } from "next/server";
import { AuthError, requireAdminApiSession, writeAuditLog } from "@/lib/auth/rbac";
import { ConfirmMediaSchema } from "@/lib/cms/validation";
import {
  fetchR2QuotaStatus,
  verifyR2ObjectExists,
} from "@/lib/r2/quota";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const session = await requireAdminApiSession();

    const body = await request.json();
    const parsed = ConfirmMediaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid media payload." },
        { status: 400 }
      );
    }

    const existsInR2 = await verifyR2ObjectExists(parsed.data.r2Key);
    if (!existsInR2) {
      return NextResponse.json(
        {
          error:
            "Uploaded image was not found in Storage. No database record was created.",
        },
        { status: 400 }
      );
    }

    const admin = createAdminSupabaseClient();
    const { data: asset, error } = await admin
      .from("media_assets")
      .insert({
        r2_key: parsed.data.r2Key,
        public_url: parsed.data.publicUrl,
        file_name: parsed.data.fileName,
        mime_type: parsed.data.mimeType,
        size_bytes: parsed.data.sizeBytes,
        width: parsed.data.width ?? null,
        height: parsed.data.height ?? null,
        alt_text: parsed.data.altText,
        module: parsed.data.module,
        uploaded_by: session.userId,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await admin.rpc("record_r2_class_a_op");

    await writeAuditLog({
      actorId: session.userId,
      action: "media.uploaded",
      entityType: "media_assets",
      entityId: asset.id,
      metadata: { r2Key: asset.r2_key, sizeBytes: asset.size_bytes },
    });

    const quota = await fetchR2QuotaStatus();
    return NextResponse.json({ asset, quota });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to save media record." },
      { status: 500 }
    );
  }
}
