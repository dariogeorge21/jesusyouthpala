"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getWorkspaceContextFromPathname } from "@/lib/auth/workspaces";
import { formatBytes, type R2QuotaEvaluation } from "@/lib/r2/config";

export interface QuotaResponse extends R2QuotaEvaluation {
  configured: boolean;
  maxFileBytes?: number;
}

export function R2StorageBanner({
  quota,
  storageHref,
}: {
  quota: QuotaResponse | null;
  storageHref?: string;
}) {
  const pathname = usePathname();
  const parsedWorkspace = getWorkspaceContextFromPathname(pathname);
  const resolvedHref =
    storageHref ?? `${parsedWorkspace?.basePath ?? "/council"}/media`;

  if (!quota) {
    return (
      <div className="rounded-2xl border border-primary/15 bg-soft-white/70 p-4 text-xs text-on-surface-muted">
        Checking storage status…
      </div>
    );
  }

  const barColor = quota.isStorageFull
    ? "bg-red-700"
    : quota.isWarning
      ? "bg-amber-600"
      : "bg-primary";

  return (
    <div
      className={`rounded-2xl border p-4 ${
        quota.isStorageFull
          ? "border-red-700/40 bg-red-50/90"
          : quota.isWarning
            ? "border-amber-700/40 bg-amber-50/90"
            : "border-primary/20 bg-soft-white/80"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-label text-label-xs uppercase text-on-surface">
            Storage (8 GB Cap)
          </span>
          {!quota.configured && (
            <span className="rounded-full bg-warm-sand px-2 py-0.5 font-meta text-[11px] text-on-surface-muted">
              Storage setup pending
            </span>
          )}
        </div>
        <span className="font-meta text-meta-sm text-on-surface tabular-nums">
          {formatBytes(quota.usedBytes)} / {formatBytes(quota.maxStorageBytes)} ({quota.usedPercent}%)
        </span>
      </div>

      <div className="mt-2 h-2 w-full rounded-full bg-primary/15 overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.min(100, quota.usedPercent)}%` }}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-muted">
        <span>
          {quota.totalObjects} stored photos ·{" "}
          {quota.classAOps.toLocaleString("en-US")} /{" "}
          {quota.maxClassAOps.toLocaleString("en-US")} monthly storage operations
        </span>
        <Link
          href={resolvedHref}
          className="font-label text-label-xs uppercase text-on-surface underline underline-offset-4 hover:text-on-secondary"
        >
          Manage Storage ↗
        </Link>
      </div>

      {(quota.isStorageFull || quota.isOpsFull) && (
        <p className="mt-2 font-body text-xs font-medium text-red-900">
          Storage limit reached! Uploads are paused so usage stays within the free storage allowance. Please delete older photos in Storage before uploading new ones.
        </p>
      )}
      {!quota.isStorageFull && !quota.isOpsFull && quota.isWarning && (
        <p className="mt-2 font-body text-xs text-amber-900">
          Approaching your 8 GB storage limit. Consider removing unused or older photos in Storage.
        </p>
      )}
    </div>
  );
}
