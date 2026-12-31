"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { emitCrudParticles } from "@/components/ui/CrudParticles";
import { getWorkspaceContextFromPathname } from "@/lib/auth/workspaces";
import { UPLOAD_VALIDATION_RULES } from "@/lib/cms/validation";
import { ALLOWED_IMAGE_MIME_TYPES, formatBytes } from "@/lib/r2/config";
import type { CropAspectPreset } from "@/lib/r2/image-editor";
import { CmsCompletionBar, Win10Spinner } from "./CmsLoadingIndicator";
import {
  ImageCropCompressModal,
  type ImageEditorConfirmPayload,
} from "./ImageCropCompressModal";
import type { QuotaResponse } from "./R2StorageBanner";

export interface UploadedAssetResult {
  id: string;
  public_url: string;
  file_name: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
}

export interface R2ImageUploaderHandle {
  hasStagedFile: () => boolean;
  clearStaged: () => void;
  commitUpload: (altOverride?: string) => Promise<UploadedAssetResult | null>;
}

interface StagedUploadData {
  fileName: string;
  blob: Blob;
  mimeType: "image/webp" | "image/jpeg" | "image/png";
  sizeBytes: number;
  width: number | null;
  height: number | null;
  previewUrl: string;
}

async function optimizeImageBeforeUpload(file: File): Promise<{
  blob: Blob;
  mimeType: "image/webp" | "image/jpeg" | "image/png";
  width: number | null;
  height: number | null;
}> {
  if (typeof window === "undefined") {
    return {
      blob: file,
      mimeType: "image/jpeg",
      width: null,
      height: null,
    };
  }

  return new Promise((resolve) => {
    const img = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1920;
      let width = img.naturalWidth;
      let height = img.naturalHeight;

      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({
          blob: file,
          mimeType:
            (file.type as "image/jpeg" | "image/png" | "image/webp") ||
            "image/jpeg",
          width,
          height,
        });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (result) => {
          if (!result || result.size > file.size) {
            resolve({
              blob: file,
              mimeType:
                (file.type as "image/jpeg" | "image/png" | "image/webp") ||
                "image/jpeg",
              width,
              height,
            });
            return;
          }
          resolve({
            blob: result,
            mimeType: "image/webp",
            width,
            height,
          });
        },
        "image/webp",
        0.84
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        blob: file,
        mimeType:
          (file.type as "image/jpeg" | "image/png" | "image/webp") ||
          "image/jpeg",
        width: null,
        height: null,
      });
    };

    img.src = objectUrl;
  });
}

function validateSelectedImageFile(
  file: File,
  maxSingleBytes: number
): string | null {
  const mime = file.type.toLowerCase();
  if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
    return `Unsupported file type. Please upload ${UPLOAD_VALIDATION_RULES.acceptedExtensionsLabel}.`;
  }

  const trimmedName = file.name.trim();
  if (!trimmedName || trimmedName.length > UPLOAD_VALIDATION_RULES.fileNameMax) {
    return `File name must be between 1 and ${UPLOAD_VALIDATION_RULES.fileNameMax} characters.`;
  }

  if (!UPLOAD_VALIDATION_RULES.fileNameRegex.test(trimmedName)) {
    return "File name may only contain letters, numbers, spaces, dots, underscores, hyphens, and parentheses.";
  }

  if (file.size <= 0) {
    return "Selected file appears to be empty.";
  }

  if (file.size > UPLOAD_VALIDATION_RULES.maxRawFileBytes) {
    return `Selected file (${formatBytes(file.size)}) is too large before compression (max ${formatBytes(UPLOAD_VALIDATION_RULES.maxRawFileBytes)}; final upload max ${formatBytes(maxSingleBytes)}).`;
  }

  return null;
}

export function R2ImageUploader({
  ref,
  module,
  currentImageUrl,
  altText = "",
  label = "Upload Photo",
  deferred = false,
  enableEditor,
  defaultAspect,
  onUploaded,
  onClear,
}: {
  ref?: Ref<R2ImageUploaderHandle>;
  module: "teams" | "activities" | "gallery" | "general";
  currentImageUrl?: string | null;
  altText?: string;
  label?: string;
  /** When true, holds the optimized image locally until `ref.current.commitUpload()` is called on form submit. */
  deferred?: boolean;
  /** Opens the crop/resize/compress confirmation modal automatically before staging/uploading. Defaults to true everywhere except gallery and activities. */
  enableEditor?: boolean;
  /** Default aspect ratio preset in the crop modal. Defaults to "1:1" for teams. */
  defaultAspect?: CropAspectPreset;
  onUploaded: (asset: UploadedAssetResult) => void;
  onClear?: () => void;
}) {
  const shouldUseEditor =
    enableEditor ?? (module !== "gallery" && module !== "activities");
  const resolvedDefaultAspect: CropAspectPreset =
    defaultAspect ?? (module === "teams" ? "1:1" : "free");

  const pathname = usePathname();
  const parsedWorkspace = getWorkspaceContextFromPathname(pathname);
  const storageHref = `${parsedWorkspace?.basePath ?? "/council"}/media`;

  const [quota, setQuota] = useState<QuotaResponse | null>(null);
  const uploadContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState("Preparing photo…");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFileInfo, setLastFileInfo] = useState<string | null>(null);
  const [staged, setStaged] = useState<StagedUploadData | null>(null);
  const [editorFile, setEditorFile] = useState<File | null>(null);
  const [stagedOriginalFile, setStagedOriginalFile] = useState<File | null>(
    null
  );

  const loadQuota = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/storage/quota", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as QuotaResponse;
        setQuota(data);
      }
    } catch {
      // Ignore transient network error
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/storage/quota", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: QuotaResponse | null) => {
        if (active && data) setQuota(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (staged?.previewUrl) {
        URL.revokeObjectURL(staged.previewUrl);
      }
    };
  }, [staged?.previewUrl]);

  const uploadBlocked = Boolean(quota && !quota.canUpload);
  const maxSingle = quota?.maxFileBytes ?? UPLOAD_VALIDATION_RULES.maxUploadBytes;

  const uploadOptimizedPayload = useCallback(
    async (
      payload: Omit<StagedUploadData, "previewUrl">,
      altOverride?: string
    ): Promise<UploadedAssetResult | null> => {
      const sanitizedAlt = (altOverride ?? altText)
        .replace(/[\x00-\x1F<>]/g, "")
        .trim()
        .slice(0, UPLOAD_VALIDATION_RULES.altTextMax);

      setUploading(true);
      setErrorMsg(null);
      setUploadProgress(28);
      setUploadStage("Checking upload quota…");

      try {
        const presignRes = await fetch("/api/admin/media/presign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: payload.fileName,
            mimeType: payload.mimeType,
            sizeBytes: payload.sizeBytes,
            module,
          }),
        });

        const presignJson = await presignRes.json();
        if (!presignRes.ok) {
          if (presignJson.quota) {
            setQuota({ ...presignJson.quota, configured: true });
          }
          setErrorMsg(
            presignJson.error || "Upload blocked by server validation."
          );
          return null;
        }

        setUploadProgress(44);
        setUploadStage("Uploading photo…");

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", presignJson.presignedUrl);
          xhr.setRequestHeader("Content-Type", payload.mimeType);
          xhr.setRequestHeader(
            "Cache-Control",
            "public, max-age=31536000, immutable"
          );
          xhr.upload.onprogress = (evt) => {
            if (evt.lengthComputable && evt.total > 0) {
              const pct = 44 + Math.round((evt.loaded / evt.total) * 48);
              setUploadProgress(Math.min(92, pct));
            }
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve();
            } else {
              reject(
                new Error(
                  "Upload failed. Check your storage configuration and connection."
                )
              );
            }
          };
          xhr.onerror = () =>
            reject(
              new Error(
                "Network error while uploading photo. Please try again."
              )
            );
          xhr.send(payload.blob);
        });

        setUploadProgress(95);
        setUploadStage("Confirming upload in database…");

        const confirmRes = await fetch("/api/admin/media/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            r2Key: presignJson.r2Key,
            publicUrl: presignJson.publicUrl,
            fileName: payload.fileName,
            mimeType: payload.mimeType,
            sizeBytes: payload.sizeBytes,
            width: payload.width,
            height: payload.height,
            altText: sanitizedAlt,
            module,
          }),
        });

        const confirmJson = await confirmRes.json();
        if (!confirmRes.ok) {
          setErrorMsg(
            confirmJson.error || "Failed to save uploaded image metadata."
          );
          return null;
        }

        setUploadProgress(100);
        setUploadStage("Upload complete");
        setLastFileInfo(
          `${payload.fileName} (${formatBytes(payload.sizeBytes)})`
        );

        if (confirmJson.quota) {
          setQuota(confirmJson.quota);
        } else {
          await loadQuota();
        }

        emitCrudParticles("create", uploadContainerRef.current);
        onUploaded(confirmJson.asset);
        return confirmJson.asset as UploadedAssetResult;
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Unexpected error uploading image."
        );
        return null;
      } finally {
        setUploading(false);
        setUploadProgress(0);
      }
    },
    [altText, loadQuota, module, onUploaded]
  );

  const clearStaged = useCallback(() => {
    setStaged((prev) => {
      if (prev?.previewUrl) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return null;
    });
    setStagedOriginalFile(null);
    setEditorFile(null);
    setLastFileInfo(null);
    setErrorMsg(null);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      hasStagedFile: () => Boolean(staged),
      clearStaged,
      commitUpload: async (altOverride?: string) => {
        if (!staged) return null;
        const asset = await uploadOptimizedPayload(
          {
            fileName: staged.fileName,
            blob: staged.blob,
            mimeType: staged.mimeType,
            sizeBytes: staged.sizeBytes,
            width: staged.width,
            height: staged.height,
          },
          altOverride
        );
        if (asset) {
          clearStaged();
        }
        return asset;
      },
    }),
    [clearStaged, staged, uploadOptimizedPayload]
  );

  const handleEditorConfirm = async (payload: ImageEditorConfirmPayload) => {
    const sourceFile = editorFile;
    setEditorFile(null);
    setErrorMsg(null);

    if (quota && quota.usedBytes + payload.blob.size > quota.maxStorageBytes) {
      setErrorMsg(
        "Storage is full! Please delete older photos in Storage before uploading new ones."
      );
      return;
    }

    if (deferred) {
      const previewUrl = URL.createObjectURL(payload.blob);
      setStagedOriginalFile(sourceFile);
      setStaged((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return {
          fileName: payload.fileName,
          blob: payload.blob,
          mimeType: payload.mimeType,
          sizeBytes: payload.blob.size,
          width: payload.width,
          height: payload.height,
          previewUrl,
        };
      });
      setLastFileInfo(
        `Ready to upload on save: ${payload.fileName} (${formatBytes(payload.blob.size)})`
      );
      return;
    }

    await uploadOptimizedPayload({
      fileName: payload.fileName,
      blob: payload.blob,
      mimeType: payload.mimeType,
      sizeBytes: payload.blob.size,
      width: payload.width,
      height: payload.height,
    });
  };

  const processFile = async (file: File) => {
    setErrorMsg(null);
    setLastFileInfo(null);

    const validationError = validateSelectedImageFile(file, maxSingle);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    if (quota && !quota.canUpload) {
      setErrorMsg(
        "Storage is full! Please delete older photos in Storage before uploading new ones."
      );
      return;
    }

    // Open interactive crop / resize / compress modal for all non-gallery/activity modules
    if (shouldUseEditor) {
      setEditorFile(file);
      return;
    }

    if (
      quota &&
      quota.usedBytes + file.size > quota.maxStorageBytes
    ) {
      setErrorMsg(
        "Storage is full! Please delete older photos in Storage before uploading new ones."
      );
      return;
    }

    setUploading(true);
    setUploadProgress(18);
    setUploadStage("Optimizing image…");
    try {
      const optimized = await optimizeImageBeforeUpload(file);
      const finalSize = optimized.blob.size;

      if (finalSize > maxSingle) {
        setErrorMsg(
          `Optimized photo (${formatBytes(finalSize)}) still exceeds ${formatBytes(maxSingle)} per-file limit.`
        );
        setUploading(false);
        return;
      }

      if (quota && quota.usedBytes + finalSize > quota.maxStorageBytes) {
        setErrorMsg(
          "Storage is full! Please delete older photos in Storage before uploading new ones."
        );
        setUploading(false);
        return;
      }

      const trimmedName = file.name.trim();

      if (deferred) {
        const previewUrl = URL.createObjectURL(optimized.blob);
        setStaged((prev) => {
          if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
          return {
            fileName: trimmedName,
            blob: optimized.blob,
            mimeType: optimized.mimeType,
            sizeBytes: finalSize,
            width: optimized.width,
            height: optimized.height,
            previewUrl,
          };
        });
        setLastFileInfo(
          `Ready to upload on save: ${trimmedName} (${formatBytes(finalSize)})`
        );
        setUploading(false);
        setUploadProgress(0);
        return;
      }

      setUploading(false);
      await uploadOptimizedPayload({
        fileName: trimmedName,
        blob: optimized.blob,
        mimeType: optimized.mimeType,
        sizeBytes: finalSize,
        width: optimized.width,
        height: optimized.height,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unexpected error preparing image."
      );
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await processFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (uploadBlocked || uploading) return;
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (uploadBlocked || uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    void processFile(file);
  };

  const activePreviewUrl = staged?.previewUrl ?? currentImageUrl ?? null;
  const hasUploadError = Boolean(errorMsg || uploadBlocked);
  const hasUploadSuccess =
    !hasUploadError && !uploading && Boolean(lastFileInfo || staged);

  return (
    <div ref={uploadContainerRef} className="space-y-3">
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-700/35 bg-red-50 px-4 py-3 text-xs text-red-900 flex flex-wrap items-center justify-between gap-2"
        >
          <span>{errorMsg}</span>
          {errorMsg.toLowerCase().includes("storage is full") && (
            <Link
              href={storageHref}
              className="font-label uppercase underline underline-offset-4"
            >
              Open Storage →
            </Link>
          )}
        </div>
      )}

      {uploading && (
        <div className="rounded-xl border border-primary/20 bg-soft-white/90 p-3.5 flex items-center gap-3">
          <Win10Spinner size="sm" label={uploadStage} />
          <div className="flex-1 min-w-0">
            <CmsCompletionBar progress={uploadProgress} label={uploadStage} />
          </div>
        </div>
      )}

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-5 transition-all duration-200 ${
          hasUploadError
            ? "border-red-600/60 bg-red-50/55 ring-1 ring-red-600/15"
            : dragging
              ? "border-primary bg-warm-sand/60"
              : hasUploadSuccess
                ? "border-emerald-600/60 bg-emerald-50/55 ring-1 ring-emerald-600/15"
                : "border-primary/25 bg-warm-sand/20 hover:border-primary/45 hover:bg-warm-sand/35"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_IMAGE_MIME_TYPES.join(",")}
          disabled={uploadBlocked || uploading}
          onChange={handleFileChange}
          className="sr-only"
        />

        <div className="space-y-3.5">
          <div className="flex items-start sm:items-center gap-3.5">
            {activePreviewUrl ? (
              <div
                className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border bg-soft-white shrink-0 transition-colors ${
                  hasUploadError
                    ? "border-red-500/50"
                    : hasUploadSuccess
                      ? "border-emerald-600/50"
                      : "border-primary/20"
                }`}
              >
                {staged?.previewUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={staged.previewUrl}
                    alt={altText || "Preview"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Image
                    src={activePreviewUrl}
                    alt={altText || "Preview"}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                )}
              </div>
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-soft-white text-primary">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
                  />
                </svg>
              </div>
            )}

            <div className="flex-1 min-w-0 space-y-1">
              <p className="text-sm font-medium text-on-surface leading-snug">
                {uploadBlocked
                  ? "Storage limit reached — delete older photos before uploading."
                  : dragging
                    ? "Drop image here to upload"
                    : activePreviewUrl
                      ? "Drag & drop a new photo to replace, or select from device"
                      : "Drag & drop a photo here, or select to upload"}
              </p>
              <p className="text-xs text-on-surface-muted leading-relaxed">
                Accepted: {UPLOAD_VALIDATION_RULES.acceptedExtensionsLabel} · Max{" "}
                {formatBytes(maxSingle)} · File name ≤{" "}
                {UPLOAD_VALIDATION_RULES.fileNameMax} chars
              </p>
              {lastFileInfo && !hasUploadError && (
                <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/20 bg-emerald-100/75 px-2.5 py-0.5 text-[11px] font-medium text-emerald-900 break-words">
                  <span aria-hidden="true">✓</span>
                  <span>{lastFileInfo}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-primary/10">
            <button
              type="button"
              disabled={uploadBlocked || uploading}
              onClick={() => fileInputRef.current?.click()}
              className={`cms-btn-press inline-flex items-center gap-2 rounded-xl px-4 py-2 font-label text-label-xs uppercase transition-colors ${
                uploadBlocked || uploading
                  ? "bg-primary/25 text-on-surface-muted cursor-not-allowed"
                  : "bg-primary text-on-primary hover:bg-on-secondary cursor-pointer"
              }`}
            >
              {uploading
                ? "Uploading…"
                : activePreviewUrl
                  ? "Replace Photo"
                  : label}
            </button>

            {shouldUseEditor && staged && stagedOriginalFile && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => setEditorFile(stagedOriginalFile)}
                className="cms-btn-press rounded-xl border border-primary/25 bg-soft-white px-3 py-2 font-label text-label-xs uppercase text-on-surface hover:bg-warm-sand cursor-pointer"
              >
                Edit / Crop
              </button>
            )}

            {activePreviewUrl && (staged || onClear) && (
              <button
                type="button"
                onClick={() => {
                  clearStaged();
                  setLastFileInfo(null);
                  setErrorMsg(null);
                  onClear?.();
                }}
                className="cms-btn-press rounded-xl border border-primary/25 bg-soft-white px-3 py-2 font-label text-label-xs uppercase text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      {shouldUseEditor && (
        <ImageCropCompressModal
          open={Boolean(editorFile)}
          file={editorFile}
          maxBytes={maxSingle}
          defaultAspect={resolvedDefaultAspect}
          onCancel={() => setEditorFile(null)}
          onConfirm={(payload) => void handleEditorConfirm(payload)}
        />
      )}
    </div>
  );
}
