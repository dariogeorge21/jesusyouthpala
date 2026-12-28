import { NextResponse } from "next/server";
import { AuthError, requireAdminApiSession } from "@/lib/auth/rbac";
import { getR2LimitsConfig } from "@/lib/r2/config";
import { fetchR2QuotaStatus } from "@/lib/r2/quota";

export async function GET() {
  try {
    await requireAdminApiSession();
    const quota = await fetchR2QuotaStatus();
    const limits = getR2LimitsConfig();
    return NextResponse.json({
      ...quota,
      maxFileBytes: limits.maxFileBytes,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to read storage quota." },
      { status: 500 }
    );
  }
}
