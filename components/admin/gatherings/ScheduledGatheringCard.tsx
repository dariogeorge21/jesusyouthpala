"use client";

import { useState } from "react";
import {
  CmsAnimatedRow,
  HoldConfirmButton,
} from "@/components/admin/CmsUiPrimitives";
import { GATHERING_WEEKDAYS } from "@/components/admin/gatherings/GatheringWizard";
import {
  format12hLabel,
  formatReadableDate,
} from "@/components/admin/gatherings/TactileSchedulePickers";
import type { ParticleOriginSnapshot } from "@/components/ui/CrudParticles";
import type { GatheringRecord } from "@/lib/cms/types";

export function ScheduledGatheringCard({
  gathering,
  onEdit,
  onDelete,
}: {
  gathering: GatheringRecord;
  onEdit: (g: GatheringRecord) => void;
  onDelete: (
    id: string,
    title: string,
    origin: ParticleOriginSnapshot | null
  ) => Promise<void>;
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const isPending = gathering.id.startsWith("opt-");

  const scheduleLabel =
    gathering.recurrence_type === "recurring"
      ? `Every ${GATHERING_WEEKDAYS[gathering.day_of_week ?? 0]}`
      : gathering.specific_date
      ? formatReadableDate(gathering.specific_date)
      : "Date not set";

  const timeRange = `${format12hLabel(gathering.from_time)} – ${format12hLabel(
    gathering.to_time
  )}`;

  return (
    <CmsAnimatedRow
      id={gathering.id}
      pending={isPending}
      className="rounded-xl border border-primary/18 bg-white/95 p-5 sm:p-6 transition-colors hover:border-primary/35 hover:bg-white"
    >
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
        {/* Main Content Hierarchy */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Primary Information */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-md px-2 py-0.5 font-label text-[10px] uppercase tracking-wider ${
                  gathering.recurrence_type === "recurring"
                    ? "bg-[#EFE7DD] text-[#5B3E2B]"
                    : "bg-[#EAE6F3] text-[#42365E]"
                }`}
              >
                {gathering.recurrence_type === "recurring"
                  ? "Recurring"
                  : "One-Time"}
              </span>

              <span
                className={`rounded-md px-2 py-0.5 font-label text-[10px] uppercase tracking-wider ${
                  gathering.is_published
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-700/20"
                    : "bg-amber-50 text-amber-900 border border-amber-700/25"
                }`}
              >
                {gathering.is_published ? "Published" : "Unpublished"}
              </span>

              {gathering.is_featured && (
                <span className="rounded-md bg-primary px-2 py-0.5 font-label text-[10px] uppercase tracking-wider text-on-primary">
                  Featured on Main Page
                </span>
              )}
            </div>

            <h3 className="mt-2 font-display text-xl text-on-surface">
              {gathering.title}
            </h3>

            <p className="mt-1 text-sm font-medium text-primary">
              {scheduleLabel} · {timeRange}
            </p>
          </div>

          {/* Secondary Information */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 border-t border-primary/10 pt-3.5 text-xs">
            <div>
              <dt className="text-on-surface-muted">Location</dt>
              <dd className="mt-0.5 font-medium text-on-surface">
                {gathering.location_name}
              </dd>
            </div>

            {gathering.team_name && (
              <div>
                <dt className="text-on-surface-muted">Ministry / Team</dt>
                <dd className="mt-0.5 font-medium text-on-surface">
                  {gathering.team_name}
                </dd>
              </div>
            )}

            {gathering.group_name && (
              <div>
                <dt className="text-on-surface-muted">Sub-Team</dt>
                <dd className="mt-0.5 font-medium text-on-surface">
                  {gathering.group_name}
                </dd>
              </div>
            )}

            {gathering.conducted_by && (
              <div>
                <dt className="text-on-surface-muted">Conducted By</dt>
                <dd className="mt-0.5 font-medium text-on-surface">
                  {gathering.conducted_by}
                </dd>
              </div>
            )}

            <div>
              <dt className="text-on-surface-muted">Contact Person</dt>
              <dd className="mt-0.5 font-medium text-on-surface">
                {gathering.contact_person_name}
              </dd>
            </div>

            <div>
              <dt className="text-on-surface-muted">Contact Phone</dt>
              <dd className="mt-0.5 font-medium text-on-surface">
                {gathering.contact_phone}
              </dd>
            </div>
          </dl>

          {/* Additional Information (only when present) */}
          {(gathering.special_note || gathering.cancelled_note) && (
            <div className="space-y-1.5 border-t border-primary/10 pt-3 text-xs">
              {gathering.special_note && (
                <p className="text-on-surface-muted">
                  <span className="font-medium text-on-surface">Note: </span>
                  {gathering.special_note}
                </p>
              )}
              {gathering.cancelled_note && (
                <p className="text-red-800">
                  <span className="font-medium">Cancelled Notice: </span>
                  {gathering.cancelled_note}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Always-discoverable Actions */}
        <div className="flex shrink-0 items-center gap-2 lg:pt-1">
          <button
            type="button"
            disabled={isPending}
            onClick={() => onEdit(gathering)}
            className="cms-btn-press rounded-lg border border-primary/25 bg-white px-4 py-2 font-label text-xs uppercase tracking-wider text-on-surface hover:bg-warm-sand cursor-pointer disabled:opacity-50"
          >
            Edit
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => setConfirmingDelete((prev) => !prev)}
            aria-expanded={confirmingDelete}
            className="cms-btn-press rounded-lg border border-red-800/30 bg-white px-4 py-2 font-label text-xs uppercase tracking-wider text-red-800 hover:bg-red-50 cursor-pointer disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Hold-to-Confirm Delete Panel */}
      {confirmingDelete && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-800/25 bg-red-50/75 p-4">
          <div>
            <p className="text-sm font-medium text-red-950">
              Confirm permanent deletion of &ldquo;{gathering.title}&rdquo;
            </p>
            <p className="mt-0.5 text-xs text-red-900/80">
              Press and hold (or hold Space/Enter) to delete. Releasing early
              cancels.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="cms-btn-press rounded-lg border border-primary/25 bg-white px-3.5 py-2 text-xs font-medium text-on-surface hover:bg-warm-sand cursor-pointer"
            >
              Cancel
            </button>
            <HoldConfirmButton
              label="Hold to Delete"
              holdingLabel="Keep holding…"
              ariaLabel={`Hold to delete ${gathering.title}`}
              holdDurationMs={1100}
              className="border-red-800/40 bg-red-700 text-white hover:bg-red-800"
              onConfirm={(origin) =>
                onDelete(gathering.id, gathering.title, origin)
              }
            />
          </div>
        </div>
      )}
    </CmsAnimatedRow>
  );
}
