import "server-only";
import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/supabase/env";
import { getR2Env, getR2S3Client, hasR2Env } from "./client";
import {
  evaluateR2Quota,
  getR2LimitsConfig,
  isAllowedImageMimeType,
  isAllowedMaterialMimeType,
  type R2QuotaEvaluation,
} from "./config";

export class R2QuotaError extends Error {
  status: number;
  code: string;
  quota?: R2QuotaEvaluation;

  constructor(
    message: string,
    status = 409,
    code = "STORAGE_QUOTA_EXCEEDED",
    quota?: R2QuotaEvaluation
  ) {
    super(message);
    this.name = "R2QuotaError";
    this.status = status;
    this.code = code;
    this.quota = quota;
  }
}

export async function fetchR2QuotaStatus(): Promise<
  R2QuotaEvaluation & { configured: boolean }
> {
  const limits = getR2LimitsConfig();
  if (!hasSupabaseAdminEnv()) {
    return {
      ...evaluateR2Quota({ usedBytes: 0, totalObjects: 0, classAOps: 0, limits }),
      configured: false,
    };
  }

  const admin = createAdminSupabaseClient();
  const currentMonth = new Date().toISOString().slice(0, 7);

  const [{ data: quotaRow }, { data: opsRow }] = await Promise.all([
    admin
      .from("storage_quota_state")
      .select("total_bytes, total_objects")
      .eq("id", 1)
      .maybeSingle(),
    admin
      .from("storage_monthly_ops")
      .select("class_a_ops")
      .eq("year_month", currentMonth)
      .maybeSingle(),
  ]);

  const usedBytes = Number(quotaRow?.total_bytes ?? 0);
  const totalObjects = Number(quotaRow?.total_objects ?? 0);
  const classAOps = Number(opsRow?.class_a_ops ?? 0);

  return {
    ...evaluateR2Quota({ usedBytes, totalObjects, classAOps, limits }),
    configured: hasR2Env(),
  };
}

function sanitizeExtension(mimeType: string): string {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/avif":
      return "avif";
    case "application/pdf":
      return "pdf";
    default:
      return "bin";
  }
}

export async function reserveAndCreatePresignedUpload(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  module: "teams" | "activities" | "gallery" | "materials" | "general";
}) {
  if (!hasR2Env()) {
    throw new R2QuotaError(
      "Storage credentials are not configured on the server.",
      503,
      "R2_NOT_CONFIGURED"
    );
  }

  const allowedMime =
    params.module === "materials"
      ? isAllowedMaterialMimeType(params.mimeType)
      : isAllowedImageMimeType(params.mimeType);

  if (!allowedMime) {
    throw new R2QuotaError(
      params.module === "materials"
        ? "Unsupported format. Please upload an image (JPEG, PNG, WebP, AVIF) or PDF."
        : "Unsupported image format. Please upload JPEG, PNG, WebP, or AVIF.",
      400,
      "INVALID_MIME_TYPE"
    );
  }

  const limits = getR2LimitsConfig();
  const effectiveMaxBytes =
    params.module === "materials"
      ? limits.maxMaterialFileBytes
      : limits.maxFileBytes;
  if (params.sizeBytes <= 0 || params.sizeBytes > effectiveMaxBytes) {
    throw new R2QuotaError(
      `File exceeds single-upload limit of ${Math.round(effectiveMaxBytes / (1024 * 1024))} MB.`,
      413,
      "FILE_TOO_LARGE"
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: rpcRows, error: rpcError } = await admin.rpc(
    "reserve_r2_upload_quota",
    {
      p_size_bytes: params.sizeBytes,
      p_max_bytes: limits.maxStorageBytes,
      p_max_class_a_ops: limits.maxClassAOps,
    }
  );

  if (rpcError) {
    throw new R2QuotaError(
      `Failed to verify storage quota: ${rpcError.message}`,
      500,
      "QUOTA_CHECK_FAILED"
    );
  }

  const check = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
  if (!check?.allowed) {
    const quota = await fetchR2QuotaStatus();
    throw new R2QuotaError(
      check?.reason ??
        "Storage is full. Please delete older photos from Storage before uploading.",
      409,
      "STORAGE_QUOTA_EXCEEDED",
      quota
    );
  }

  const { bucketName, publicBaseUrl } = getR2Env();
  const ext = sanitizeExtension(params.mimeType);
  const yearMonth = new Date().toISOString().slice(0, 7);
  const r2Key = `cms/${params.module}/${yearMonth}/${randomUUID()}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: r2Key,
    ContentType: params.mimeType,
    ContentLength: params.sizeBytes,
    CacheControl: "public, max-age=31536000, immutable",
  });

  const presignedUrl = await getSignedUrl(getR2S3Client(), command, {
    expiresIn: 180,
  });

  return {
    presignedUrl,
    r2Key,
    publicUrl: `${publicBaseUrl}/${r2Key}`,
    maxFileBytes: limits.maxFileBytes,
  };
}

export async function verifyR2ObjectExists(r2Key: string): Promise<boolean> {
  if (!hasR2Env()) return false;
  const { bucketName } = getR2Env();
  try {
    await getR2S3Client().send(
      new HeadObjectCommand({
        Bucket: bucketName,
        Key: r2Key,
      })
    );
    return true;
  } catch {
    return false;
  }
}

export async function deleteR2AssetById(assetId: string) {
  const admin = createAdminSupabaseClient();
  const { data: asset, error: fetchError } = await admin
    .from("media_assets")
    .select("id, r2_key, size_bytes")
    .eq("id", assetId)
    .maybeSingle();

  if (fetchError || !asset) {
    throw new R2QuotaError("Media asset not found.", 404, "ASSET_NOT_FOUND");
  }

  if (hasR2Env()) {
    const { bucketName } = getR2Env();
    await getR2S3Client().send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: asset.r2_key,
      })
    );
    await admin.rpc("record_r2_class_a_op");
  }

  const { error: deleteError } = await admin
    .from("media_assets")
    .delete()
    .eq("id", assetId);

  if (deleteError) {
    throw new R2QuotaError(deleteError.message, 500, "ASSET_DELETE_FAILED");
  }

  return asset;
}
