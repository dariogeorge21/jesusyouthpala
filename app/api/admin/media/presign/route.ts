import { NextResponse } from "next/server";
import { AuthError, requireAdminApiSession } from "@/lib/auth/rbac";
import { PresignMediaSchema } from "@/lib/cms/validation";
import { R2QuotaError, reserveAndCreatePresignedUpload } from "@/lib/r2/quota";

export async function POST(request: Request) {
  try {
    await requireAdminApiSession();

    const body = await request.json();
    const parsed = PresignMediaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid upload request.",
        },
        { status: 400 }
      );
    }

    const result = await reserveAndCreatePresignedUpload(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof R2QuotaError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          quota: err.quota,
        },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to prepare upload to Storage." },
      { status: 500 }
    );
  }
}
