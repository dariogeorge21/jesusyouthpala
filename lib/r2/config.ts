export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const ALLOWED_MATERIAL_MIME_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  "application/pdf",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];
export type AllowedMaterialMimeType =
  (typeof ALLOWED_MATERIAL_MIME_TYPES)[number];

export function isAllowedImageMimeType(
  mime: string
): mime is AllowedImageMimeType {
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime);
}

export function isAllowedMaterialMimeType(
  mime: string
): mime is AllowedMaterialMimeType {
  return (ALLOWED_MATERIAL_MIME_TYPES as readonly string[]).includes(mime);
}

export interface R2LimitsConfig {
  maxStorageBytes: number;
  warnStorageBytes: number;
  maxClassAOps: number;
  maxFileBytes: number;
  maxMaterialFileBytes: number;
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

/**
 * Safety caps deliberately below Cloudflare R2 free-tier boundaries:
 * - Free tier: 10 GB storage, 1,000,000 Class A ops/month
 * - Hard cap:  8.0 GB storage, 750,000 Class A ops/month
 * - Warning:   6.5 GB storage
 */
export function getR2LimitsConfig(): R2LimitsConfig {
  const maxStorageBytes = parsePositiveInt(
    process.env.R2_MAX_STORAGE_BYTES,
    8_000_000_000
  );
  const warnStorageBytes = Math.min(
    maxStorageBytes,
    parsePositiveInt(process.env.R2_WARN_STORAGE_BYTES, 6_500_000_000)
  );
  const maxClassAOps = parsePositiveInt(
    process.env.R2_MAX_CLASS_A_OPS,
    750_000
  );
  const maxFileBytes = parsePositiveInt(
    process.env.R2_MAX_FILE_BYTES,
    5_242_880
  );
  const maxMaterialFileBytes = parsePositiveInt(
    process.env.R2_MAX_MATERIAL_FILE_BYTES,
    26_214_400
  );

  return {
    maxStorageBytes,
    warnStorageBytes,
    maxClassAOps,
    maxFileBytes,
    maxMaterialFileBytes,
  };
}

export interface R2QuotaEvaluation {
  usedBytes: number;
  totalObjects: number;
  maxStorageBytes: number;
  warnStorageBytes: number;
  usedPercent: number;
  classAOps: number;
  maxClassAOps: number;
  isWarning: boolean;
  isStorageFull: boolean;
  isOpsFull: boolean;
  canUpload: boolean;
}

export function evaluateR2Quota(params: {
  usedBytes: number;
  totalObjects: number;
  classAOps: number;
  limits?: R2LimitsConfig;
  incomingBytes?: number;
}): R2QuotaEvaluation {
  const limits = params.limits ?? getR2LimitsConfig();
  const incoming = Math.max(0, params.incomingBytes ?? 0);
  const projectedBytes = params.usedBytes + incoming;
  const usedPercent =
    limits.maxStorageBytes > 0
      ? Math.min(100, Number(((params.usedBytes / limits.maxStorageBytes) * 100).toFixed(2)))
      : 100;

  const isStorageFull = projectedBytes > limits.maxStorageBytes || params.usedBytes >= limits.maxStorageBytes;
  const isOpsFull = params.classAOps + 1 > limits.maxClassAOps;
  const isWarning =
    params.usedBytes >= limits.warnStorageBytes ||
    params.classAOps >= Math.floor(limits.maxClassAOps * 0.85);

  return {
    usedBytes: params.usedBytes,
    totalObjects: params.totalObjects,
    maxStorageBytes: limits.maxStorageBytes,
    warnStorageBytes: limits.warnStorageBytes,
    usedPercent,
    classAOps: params.classAOps,
    maxClassAOps: limits.maxClassAOps,
    isWarning,
    isStorageFull,
    isOpsFull,
    canUpload: !isStorageFull && !isOpsFull,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1000))
  );
  const value = bytes / Math.pow(1000, idx);
  return `${value >= 100 ? value.toFixed(0) : value.toFixed(2)} ${units[idx]}`;
}
