"use client";

import { useEffect, useRef, useState } from "react";
import { CmsAnimatedRow } from "@/components/admin/CmsUiPrimitives";
import {
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import type { PrayerContentFormat, PrayerRecord } from "@/lib/cms/types";

const HOLD_DURATION_MS = 900;

function formatLabel(format: PrayerContentFormat): string {
  switch (format) {
    case "markdown":
      return "Formatted";
    case "plain_text":
      return "Simple Text";
    case "gdrive_link":
      return "Google Drive";
  }
}

export function SavedPrayerCard({
  prayer,
  isEditing,
  onEdit,
  onDelete,
}: {
  prayer: PrayerRecord;
  isEditing: boolean;
  onEdit: (prayer: PrayerRecord) => void;
  onDelete: (
    prayer: PrayerRecord,
    origin: ParticleOriginSnapshot | null
  ) => void;
}) {
  const [holdProgress, setHoldProgress] = useState(0);
  const [showKeyboardConfirm, setShowKeyboardConfirm] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const originRef = useRef<ParticleOriginSnapshot | null>(null);
  const triggeredRef = useRef(false);

  const isPending = prayer.id.startsWith("opt-");

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const cancelHold = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    triggeredRef.current = false;
    setHoldProgress(0);
  };

  const startHold = (target: HTMLElement) => {
    if (isPending) return;
    originRef.current = snapshotElementCenter(target);
    startRef.current = performance.now();
    triggeredRef.current = false;

    const tick = (now: number) => {
      const pct = Math.min(
        100,
        ((now - startRef.current) / HOLD_DURATION_MS) * 100
      );
      setHoldProgress(pct);
      if (pct >= 100) {
        if (!triggeredRef.current) {
          triggeredRef.current = true;
          rafRef.current = null;
          setHoldProgress(0);
          onDelete(prayer, originRef.current);
        }
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  return (
    <CmsAnimatedRow
      id={prayer.id}
      pending={isPending}
      className={`rounded-xl border p-4 sm:p-5 transition-colors ${
        isEditing
          ? "border-primary/45 bg-[#FAF5EE]"
          : "border-primary/15 bg-white hover:border-primary/30 hover:bg-[#FFFEFC]"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Info */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#F2EAE0] px-1.5 font-label text-[11px] font-medium text-on-surface-muted tabular-nums">
              {String(prayer.display_order).padStart(2, "0")}
            </span>

            <h3 className="font-display text-lg text-on-surface">
              {prayer.prayer_name}
            </h3>

            <span className="rounded-full bg-[#F6F1EA] px-2.5 py-0.5 font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
              {formatLabel(prayer.content_format)}
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-[10px] uppercase tracking-wider ${
                prayer.is_published
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-700/20"
                  : "bg-amber-50 text-amber-900 border border-amber-700/25"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  prayer.is_published ? "bg-emerald-600" : "bg-amber-600"
                }`}
              />
              {prayer.is_published ? "Published" : "Draft"}
            </span>
          </div>

          {prayer.excerpt && (
            <p className="text-sm text-on-surface-muted leading-relaxed line-clamp-2">
              {prayer.excerpt}
            </p>
          )}
        </div>

        {/* Right: Actions */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            disabled={isPending}
            onClick={() => onEdit(prayer)}
            className="cms-btn-press inline-flex min-h-10 sm:h-9 items-center justify-center gap-1.5 rounded-lg border border-primary/25 bg-white px-3.5 text-xs font-medium text-on-surface hover:bg-[#FAF5EE] cursor-pointer disabled:opacity-50"
          >
            <svg
              className="h-3.5 w-3.5 text-on-surface-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            <span>Edit</span>
          </button>

          {/* Hold-to-Delete control */}
          <button
            type="button"
            disabled={isPending}
            onPointerDown={(e) => startHold(e.currentTarget)}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setShowKeyboardConfirm(true);
              }
            }}
            onContextMenu={(e) => e.preventDefault()}
            title="Press and hold to delete (or press Enter for delete options)"
            aria-label={`Hold to delete ${prayer.prayer_name}`}
            className="relative inline-flex min-h-10 sm:h-9 items-center justify-center overflow-hidden rounded-lg border border-red-800/25 bg-white px-3.5 text-xs font-medium text-red-800 hover:bg-red-50/70 select-none touch-none cursor-pointer transition-colors disabled:opacity-50"
          >
            <span
              className="pointer-events-none absolute inset-y-0 left-0 bg-red-600/20 transition-none"
              style={{ width: `${holdProgress}%` }}
            />
            <span className="relative z-10">
              {holdProgress > 0 ? "Keep holding…" : "Hold to Delete"}
            </span>
          </button>
        </div>
      </div>

      {/* Keyboard / Direct Accessibility Confirmation Alternative */}
      {showKeyboardConfirm && (
        <div
          role="alertdialog"
          aria-label={`Confirm deletion of ${prayer.prayer_name}`}
          className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-800/20 bg-red-50/75 px-3.5 py-2.5 text-xs"
        >
          <span className="text-red-950 font-medium">
            Remove &ldquo;{prayer.prayer_name}&rdquo;? You can undo right after.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowKeyboardConfirm(false)}
              className="rounded-md border border-primary/20 bg-white px-2.5 py-1 text-on-surface hover:bg-warm-sand cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={(e) => {
                setShowKeyboardConfirm(false);
                onDelete(prayer, snapshotElementCenter(e.currentTarget));
              }}
              className="rounded-md bg-red-700 px-2.5 py-1 text-white hover:bg-red-800 cursor-pointer"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      )}
    </CmsAnimatedRow>
  );
}
