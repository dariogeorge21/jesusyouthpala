"use client";

import { AnimatePresence } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CmsAnimatedRow,
  CmsFeedbackBanner,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import {
  R2StorageBanner,
  type QuotaResponse,
} from "@/components/admin/R2StorageBanner";
import {
  emitCrudParticles,
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import type { MediaAssetRecord } from "@/lib/cms/types";
import { formatBytes } from "@/lib/r2/config";

export function MediaLibraryManager({
  initialAssets,
  initialQuota,
  canDeleteAll,
  currentUserId,
}: {
  initialAssets: MediaAssetRecord[];
  initialQuota: QuotaResponse;
  canDeleteAll: boolean;
  currentUserId: string;
}) {
  const router = useRouter();
  const [assets, setAssets] = useState<MediaAssetRecord[]>(initialAssets);
  const [quota, setQuota] = useState<QuotaResponse>(initialQuota);
  const [sort, setSort] = useState<"oldest" | "largest" | "newest">("oldest");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [retryAction, setRetryAction] = useState<(() => Promise<void>) | null>(
    null
  );

  const sortedAssets = [...assets].sort((a, b) => {
    if (sort === "largest") return b.size_bytes - a.size_bytes;
    if (sort === "newest")
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });

  const executeDelete = async (
    asset: MediaAssetRecord,
    origin?: ParticleOriginSnapshot | null
  ) => {
    const prevAssets = assets;
    const prevQuota = quota;

    // Optimistic removal + immediate optimistic quota relief
    const nextUsed = Math.max(0, quota.usedBytes - asset.size_bytes);
    const nextObjects = Math.max(0, quota.totalObjects - 1);
    const nextPct =
      quota.maxStorageBytes > 0
        ? Math.min(100, Number(((nextUsed / quota.maxStorageBytes) * 100).toFixed(2)))
        : 0;

    setDeletingId(asset.id);
    setFeedback(null);
    setRetryAction(null);
    setAssets((prev) => prev.filter((item) => item.id !== asset.id));
    setQuota((prev) => ({
      ...prev,
      usedBytes: nextUsed,
      totalObjects: nextObjects,
      usedPercent: nextPct,
      isStorageFull: nextUsed >= prev.maxStorageBytes,
      canUpload: nextUsed < prev.maxStorageBytes && !prev.isOpsFull,
    }));

    try {
      const res = await fetch(`/api/admin/media/${asset.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setAssets(prevAssets);
        setQuota(prevQuota);
        setFeedback({ type: "err", text: json.error || "Failed to delete asset." });
        setRetryAction(() => () => executeDelete(asset, origin));
        return;
      }

      if (json.quota) setQuota(json.quota);
      setFeedback({ type: "ok", text: `Deleted "${asset.file_name}".` });
      emitCrudParticles("delete", origin);
      router.refresh();
    } catch {
      setAssets(prevAssets);
      setQuota(prevQuota);
      setFeedback({ type: "err", text: "Network error deleting photo." });
      setRetryAction(() => () => executeDelete(asset, origin));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDelete = async (
    asset: MediaAssetRecord,
    origin?: ParticleOriginSnapshot | null
  ) => {
    if (
      !confirm(
        `Delete "${asset.file_name}" (${formatBytes(asset.size_bytes)}) from Storage? Any linked entry will lose this image.`
      )
    ) {
      return;
    }
    await executeDelete(asset, origin);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-deck border border-primary/20 bg-soft-white/85 p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-label text-label-xs uppercase text-on-surface-muted">
              STORAGE
            </span>
            <h1 className="mt-1 font-display text-2xl text-on-surface">
              Stored Photos &amp; Quota Management
            </h1>
          </div>

          <select
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as "oldest" | "largest" | "newest")
            }
            className="h-10 rounded-xl border border-primary/25 bg-soft-white px-3 text-xs font-label uppercase"
          >
            <option value="oldest">Oldest First (Recommended to Prune)</option>
            <option value="largest">Largest Files First</option>
            <option value="newest">Newest First</option>
          </select>
        </div>

        <R2StorageBanner quota={quota} />

        <CmsFeedbackBanner
          feedback={feedback}
          onRetry={retryAction}
          onDismiss={() => setFeedback(null)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence initial={false}>
          {sortedAssets.map((asset) => {
            const canDelete = canDeleteAll || asset.uploaded_by === currentUserId;
            return (
              <CmsAnimatedRow
                key={asset.id}
                id={asset.id}
                className="rounded-2xl border border-primary/20 bg-soft-white/85 overflow-hidden flex flex-col"
              >
                <div className="relative w-full h-44 bg-warm-sand">
                  <Image
                    src={asset.public_url}
                    alt={asset.alt_text || asset.file_name}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-warm-sand px-2 py-0.5 font-label text-[10px] uppercase">
                        {asset.module}
                      </span>
                      <span className="font-meta text-xs text-on-surface-muted tabular-nums">
                        {formatBytes(asset.size_bytes)}
                      </span>
                    </div>
                    <p className="mt-2 font-title text-sm text-on-surface truncate">
                      {asset.file_name}
                    </p>
                    <p className="text-[11px] text-on-surface-muted">
                      {new Date(asset.created_at).toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                    </p>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      disabled={deletingId === asset.id}
                      onClick={(e) =>
                        void handleDelete(
                          asset,
                          snapshotElementCenter(e.currentTarget)
                        )
                      }
                      className="cms-btn-press w-full rounded-xl border border-red-800/30 py-2 font-label text-[11px] uppercase text-error-ink hover:bg-error-surface disabled:opacity-50 cursor-pointer"
                    >
                      {deletingId === asset.id ? "Deleting…" : "Delete & Free Space"}
                    </button>
                  )}
                </div>
              </CmsAnimatedRow>
            );
          })}
        </AnimatePresence>

        {sortedAssets.length === 0 && (
          <div className="col-span-full rounded-2xl border border-primary/20 bg-soft-white/70 p-8 text-center text-sm text-on-surface-muted">
            No photos in Storage yet.
          </div>
        )}
      </div>
    </div>
  );
}
