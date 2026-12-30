"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { CmsAnimatedRow } from "@/components/admin/CmsUiPrimitives";
import { RollingPrayerCount } from "@/components/admin/prayer/PraySlideControl";
import {
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import type { PrayerRequestRecord } from "@/lib/cms/types";

function buildWhatsappShareHref(item: PrayerRequestRecord): string {
  const message = [
    "Jesus Youth Pala Website — Prayer Intention",
    `Visibility: ${item.visibility.toUpperCase()}`,
    `From: ${item.author_name}`,
    "",
    item.request_text,
  ].join("\n");
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function InlineSpinner({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-80"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

export interface PrayerItemPendingState {
  praying?: boolean;
  togglingApproval?: boolean;
  deleting?: boolean;
}

export function PrayerRequestItem({
  request,
  displayCount,
  hasPrayed,
  justPrayed,
  canManageSettings,
  pending,
  onPray,
  onToggleApproval,
  onDelete,
}: {
  request: PrayerRequestRecord;
  displayCount: number;
  hasPrayed: boolean;
  justPrayed: boolean;
  canManageSettings: boolean;
  pending: PrayerItemPendingState;
  onPray: (origin: ParticleOriginSnapshot | null) => void;
  onToggleApproval: (origin: ParticleOriginSnapshot | null) => void;
  onDelete: (origin: ParticleOriginSnapshot | null) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const isAnonymous = request.author_name.trim().toLowerCase() === "anonymous";
  const isPrivate = request.visibility === "private";
  const isPublicLive = request.visibility === "public" && request.is_approved;
  const isPendingApproval =
    request.visibility === "public" && !request.is_approved;

  const isBusy = Boolean(
    pending.praying || pending.togglingApproval || pending.deleting
  );

  return (
    <CmsAnimatedRow
      id={request.id}
      pending={Boolean(pending.deleting)}
      className="py-5 px-3 sm:px-4 -mx-3 sm:-mx-4 rounded-xl transition-colors hover:bg-[#FAF7F2]/80"
    >
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 lg:gap-6">
        {/* A. Request Information */}
        <div className="flex-1 min-w-0 space-y-2.5">
          {/* Top Metadata Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-surface">
              {isAnonymous && (
                <svg
                  className="h-3.5 w-3.5 text-on-surface-muted"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              )}
              <span>{request.author_name}</span>
            </span>

            {/* Privacy / Visibility Badge */}
            {isPrivate && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-700/20 bg-amber-50/70 px-2.5 py-0.5 font-label text-[10px] uppercase tracking-wider text-amber-900 transition-all">
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                Private
              </span>
            )}

            {isPublicLive && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-700/20 bg-emerald-50/80 px-2.5 py-0.5 font-label text-[10px] uppercase tracking-wider text-emerald-800 transition-all">
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                Public
              </span>
            )}

            {isPendingApproval && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-700/25 bg-amber-50 px-2.5 py-0.5 font-label text-[10px] uppercase tracking-wider text-amber-900 transition-all">
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                Pending approval
              </span>
            )}

            {/* Prayer Count */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EFE8] px-2.5 py-0.5">
              <svg
                className={`h-3.5 w-3.5 transition-colors ${
                  hasPrayed ? "text-emerald-700" : "text-primary/80"
                }`}
                viewBox="0 0 24 24"
                fill={hasPrayed ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <RollingPrayerCount value={displayCount} justPrayed={justPrayed} />
            </span>
          </div>

          {/* Prayer Intention Body */}
          <p className="font-body text-sm leading-relaxed text-on-surface/90 text-pretty max-w-3xl break-words">
            {request.request_text}
          </p>
        </div>

        {/* B. Action Area */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 lg:pt-0.5">
          {/* Primary Action: I Prayed */}
          <motion.button
            type="button"
            disabled={hasPrayed || pending.deleting}
            whileTap={prefersReduced || hasPrayed ? undefined : { scale: 0.97 }}
            onClick={(e) => onPray(snapshotElementCenter(e.currentTarget))}
            aria-label={
              hasPrayed
                ? `Already prayed for ${request.author_name}`
                : `Pray for ${request.author_name}`
            }
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-all ${
              hasPrayed
                ? "border border-emerald-700/25 bg-emerald-50 text-emerald-900 cursor-default"
                : "bg-emerald-800 text-white shadow-xs hover:bg-emerald-900 cursor-pointer disabled:opacity-60"
            }`}
          >
            {hasPrayed ? (
              <>
                <svg
                  className="h-3.5 w-3.5 text-emerald-700"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Prayed ✓</span>
              </>
            ) : (
              <>
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                <span>I Prayed</span>
              </>
            )}
          </motion.button>

          {/* Secondary Action: Share to WhatsApp */}
          <a
            href={buildWhatsappShareHref(request)}
            target="_blank"
            rel="noopener noreferrer"
            title="Share prayer request via WhatsApp"
            className="cms-btn-press inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/20 bg-white px-3 text-xs font-medium text-on-surface hover:bg-[#FAF7F2] transition-colors"
          >
            <svg
              className="h-3.5 w-3.5 text-emerald-700"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.984-4.344-5.141-4.547-.141-.203-1.219-1.625-1.219-3.094 0-1.469.766-2.188 1.047-2.484.266-.297.594-.375.797-.375.203 0 .391 0 .563.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.094.203-.141.328-.297.5-.141.172-.313.391-.438.516-.156.156-.313.328-.141.641.188.313.813 1.344 1.75 2.172 1.203 1.078 2.219 1.406 2.531 1.563.313.156.5.125.688-.078.188-.219.797-.938 1.016-1.266.203-.313.422-.266.703-.156.297.109 1.844.875 2.156 1.031.313.156.531.234.609.359.078.125.078.734-.172 1.438z" />
            </svg>
            <span>Share</span>
          </a>

          {/* Privacy Management (Public requests) */}
          {canManageSettings && request.visibility === "public" && (
            <button
              type="button"
              disabled={pending.togglingApproval || isBusy}
              onClick={(e) =>
                onToggleApproval(snapshotElementCenter(e.currentTarget))
              }
              title={
                request.is_approved
                  ? "Hide this intention from the public Prayer Corner"
                  : "Approve this intention for the public Prayer Corner"
              }
              className="cms-btn-press inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/20 bg-white px-3 text-xs font-medium text-on-surface hover:bg-[#FAF7F2] transition-colors cursor-pointer disabled:opacity-60"
            >
              {pending.togglingApproval ? (
                <InlineSpinner />
              ) : request.is_approved ? (
                <svg
                  className="h-3.5 w-3.5 text-on-surface-muted"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg
                  className="h-3.5 w-3.5 text-emerald-700"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
              <span>
                {request.is_approved ? "Hide from public" : "Approve public"}
              </span>
            </button>
          )}

          {/* Destructive Action: Small Trash Icon */}
          {canManageSettings && (
            <button
              type="button"
              disabled={pending.deleting || isBusy}
              onClick={() => setConfirmingDelete((prev) => !prev)}
              aria-label={`Delete prayer request from ${request.author_name}`}
              aria-expanded={confirmingDelete}
              title="Delete prayer request"
              className="cms-btn-press inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-800/15 bg-white text-red-700/80 hover:bg-red-50 hover:text-red-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              {pending.deleting ? (
                <InlineSpinner />
              ) : (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Confirmation Dialog for Permanent Deletion */}
      {confirmingDelete && (
        <div
          role="alertdialog"
          aria-label="Confirm prayer request deletion"
          className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-800/20 bg-red-50/75 px-4 py-3"
        >
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-red-950">
              Delete prayer request from {request.author_name}?
            </p>
            <p className="text-xs text-red-900/80">
              This action cannot be undone and will permanently remove the
              intention.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="cms-btn-press rounded-lg border border-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-warm-sand cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={pending.deleting}
              onClick={(e) => {
                setConfirmingDelete(false);
                onDelete(snapshotElementCenter(e.currentTarget));
              }}
              className="cms-btn-press rounded-lg bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 cursor-pointer disabled:opacity-60"
            >
              Delete permanently
            </button>
          </div>
        </div>
      )}
    </CmsAnimatedRow>
  );
}

export function PrayerRequestsSkeleton() {
  return (
    <div className="divide-y divide-primary/12" aria-hidden="true">
      {[1, 2, 3].map((idx) => (
        <div
          key={idx}
          className="py-5 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4"
        >
          <div className="flex-1 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="h-4 w-28 rounded-md cms-skeleton-shimmer" />
              <div className="h-5 w-16 rounded-full cms-skeleton-shimmer" />
              <div className="h-5 w-20 rounded-full cms-skeleton-shimmer" />
            </div>
            <div className="h-4 w-4/5 rounded-md cms-skeleton-shimmer" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-24 rounded-lg cms-skeleton-shimmer" />
            <div className="h-9 w-20 rounded-lg cms-skeleton-shimmer" />
            <div className="h-9 w-9 rounded-lg cms-skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}
