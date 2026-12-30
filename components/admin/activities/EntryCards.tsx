"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  CmsAnimatedRow,
  HoldConfirmButton,
} from "@/components/admin/CmsUiPrimitives";
import { VelocityTiltSurface } from "@/components/ui/VelocityTilt";
import type {
  ActivityFocusField,
  AnnouncementFocusField,
} from "@/components/admin/activities/ActivityAnnouncementDrawers";
import type { ParticleOriginSnapshot } from "@/components/ui/CrudParticles";
import type { ActivityRecord, AnnouncementRecord } from "@/lib/cms/types";

function DragHandle({ label }: { label: string }) {
  return (
    <div
      title="Drag to reorder"
      aria-label={`Drag handle for ${label}`}
      className="flex h-8 w-5 shrink-0 cursor-grab items-center justify-center rounded-md text-on-surface-muted/55 hover:bg-[#FAF7F2] hover:text-on-surface active:cursor-grabbing"
    >
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <circle cx="9" cy="6" r="1.5" />
        <circle cx="15" cy="6" r="1.5" />
        <circle cx="9" cy="12" r="1.5" />
        <circle cx="15" cy="12" r="1.5" />
        <circle cx="9" cy="18" r="1.5" />
        <circle cx="15" cy="18" r="1.5" />
      </svg>
    </div>
  );
}

function OriginContextMenu({
  label,
  items,
}: {
  label: string;
  items: Array<{
    label: string;
    danger?: boolean;
    dividerBefore?: boolean;
    onSelect: () => void;
  }>;
}) {
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("top right");
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nearBottom = window.innerHeight - rect.bottom < 220;
          setOrigin(nearBottom ? "bottom right" : "top right");
          setOpen((o) => !o);
        }}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/18 bg-white text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer"
      >
        ⋯
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={prefersReduced ? false : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: origin }}
            className="absolute right-0 z-40 mt-1.5 w-48 rounded-xl border border-primary/20 bg-white p-1 shadow-lg"
          >
            {items.map((item) => (
              <div key={item.label}>
                {item.dividerBefore && (
                  <div className="my-1 border-t border-primary/10" />
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    item.onSelect();
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer transition-colors ${
                    item.danger
                      ? "text-red-700 hover:bg-red-50"
                      : "text-on-surface hover:bg-[#FAF7F2]"
                  }`}
                >
                  {item.label}
                </button>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function formatTimestamp(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(d);
}

export function ActivityListCard({
  activity,
  index,
  total,
  canEdit,
  isDragging,
  isReordering,
  onDragStart,
  onDrop,
  onDragEnd,
  onMove,
  onEdit,
  onTogglePublished,
  onDelete,
}: {
  activity: ActivityRecord;
  index: number;
  total: number;
  canEdit: boolean;
  isDragging: boolean;
  isReordering: boolean;
  onDragStart: (id: string) => void;
  onDrop: (targetId: string) => void;
  onDragEnd: () => void;
  onMove: (id: string, targetOrder: number) => void;
  onEdit: (activity: ActivityRecord, focus?: ActivityFocusField) => void;
  onTogglePublished: (activity: ActivityRecord) => void;
  onDelete: (
    activity: ActivityRecord,
    origin: ParticleOriginSnapshot | null
  ) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const isPending = activity.id.startsWith("opt-");
  const isExpanded = pinnedOpen || hovered;
  const addedLabel = formatTimestamp(activity.created_at);
  const updatedLabel = formatTimestamp(activity.updated_at);

  return (
    <CmsAnimatedRow
      id={activity.id}
      pending={isPending}
      className={`rounded-xl border bg-white p-4 transition-all ${
        isDragging
          ? "border-primary/45 opacity-60"
          : isExpanded
            ? "border-primary/35 shadow-[0_6px_18px_-12px_rgba(111,78,55,0.2)]"
            : "border-primary/15 hover:border-primary/30"
      }`}
    >
      <VelocityTiltSurface
        draggable={canEdit && !isPending && !isReordering}
        onDragStart={() => onDragStart(activity.id)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => onDrop(activity.id)}
        onDragEnd={onDragEnd}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHovered(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setHovered(false);
        }}
        onClick={() => setPinnedOpen((v) => !v)}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setPinnedOpen((v) => !v);
          }
        }}
        className="flex flex-col sm:flex-row sm:items-center gap-3.5 cursor-pointer rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary/40"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {canEdit && <DragHandle label={activity.title} />}

          <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-primary/12 bg-[#FAF7F2]">
            <Image
              src={activity.image_url}
              alt={activity.image_alt || activity.title}
              fill
              sizes="80px"
              className="object-cover"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-label text-[10px] text-on-surface-muted tabular-nums">
                #{String(activity.display_order ?? index + 1).padStart(2, "0")}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-label text-[10px] uppercase ${
                  activity.is_published
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-700/20"
                    : "bg-amber-50 text-amber-900 border border-amber-700/25"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    activity.is_published ? "bg-emerald-600" : "bg-amber-600"
                  }`}
                />
                {activity.is_published ? "Published" : "Draft"}
              </span>
              <span className="text-xs text-on-surface-muted">
                {activity.activity_date}
              </span>
            </div>

            <h3 className="font-title text-base text-on-surface truncate">
              {activity.title}
            </h3>

            {activity.team_name && (
              <p className="text-xs text-primary/80">{activity.team_name}</p>
            )}
          </div>
        </div>

        {canEdit && (
          <div
            className="flex items-center justify-end gap-1.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={index === 0 || isReordering || isPending}
              onClick={() => onMove(activity.id, index)}
              aria-label={`Move ${activity.title} up`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/15 bg-white text-xs text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer disabled:opacity-35"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={index === total - 1 || isReordering || isPending}
              onClick={() => onMove(activity.id, index + 2)}
              aria-label={`Move ${activity.title} down`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/15 bg-white text-xs text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer disabled:opacity-35"
            >
              ↓
            </button>

            <OriginContextMenu
              label={`Actions for ${activity.title}`}
              items={[
                { label: "Edit activity", onSelect: () => onEdit(activity, "title") },
                { label: "Change date", onSelect: () => onEdit(activity, "date") },
                { label: "Replace image", onSelect: () => onEdit(activity, "image") },
                {
                  label: "Edit description",
                  onSelect: () => onEdit(activity, "description"),
                },
                {
                  label: activity.is_published ? "Move to Draft" : "Publish now",
                  onSelect: () => onTogglePublished(activity),
                },
                {
                  label: "Delete…",
                  danger: true,
                  dividerBefore: true,
                  onSelect: () => setConfirmDelete(true),
                },
              ]}
            />
          </div>
        )}
      </VelocityTiltSurface>

      {/* Smooth Hover / Click Expand Details */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={
              prefersReduced ? { opacity: 1 } : { height: "auto", opacity: 1 }
            }
            exit={prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-3.5 border-t border-primary/12 pt-3.5 space-y-2.5 text-xs">
              {activity.summary && (
                <p className="font-medium text-on-surface/90 leading-relaxed">
                  {activity.summary}
                </p>
              )}
              <p className="text-on-surface-muted whitespace-pre-line leading-relaxed break-words">
                {activity.description}
              </p>
              {(addedLabel || updatedLabel) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-on-surface-muted/85">
                  {addedLabel && (
                    <span>
                      <strong className="font-medium text-on-surface">
                        Added:
                      </strong>{" "}
                      {addedLabel}
                    </span>
                  )}
                  {updatedLabel && (
                    <span>
                      <strong className="font-medium text-on-surface">
                        Updated:
                      </strong>{" "}
                      {updatedLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {confirmDelete && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-800/20 bg-red-50/75 px-4 py-3">
          <p className="text-xs font-medium text-red-950">
            Hold to permanently delete &ldquo;{activity.title}&rdquo;.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-warm-sand cursor-pointer"
            >
              Cancel
            </button>
            <HoldConfirmButton
              label="Hold to Delete"
              holdingLabel="Keep holding…"
              ariaLabel={`Hold to delete ${activity.title}`}
              holdDurationMs={1000}
              className="border-red-800/35 bg-red-700 text-white hover:bg-red-800"
              onConfirm={(origin) => {
                setConfirmDelete(false);
                onDelete(activity, origin);
              }}
            />
          </div>
        </div>
      )}
    </CmsAnimatedRow>
  );
}

export function AnnouncementListCard({
  announcement,
  index,
  total,
  canEdit,
  isDragging,
  isReordering,
  onDragStart,
  onDrop,
  onDragEnd,
  onMove,
  onEdit,
  onTogglePublished,
  onDelete,
}: {
  announcement: AnnouncementRecord;
  index: number;
  total: number;
  canEdit: boolean;
  isDragging: boolean;
  isReordering: boolean;
  onDragStart: (id: string) => void;
  onDrop: (targetId: string) => void;
  onDragEnd: () => void;
  onMove: (id: string, targetOrder: number) => void;
  onEdit: (
    announcement: AnnouncementRecord,
    focus?: AnnouncementFocusField
  ) => void;
  onTogglePublished: (announcement: AnnouncementRecord) => void;
  onDelete: (
    announcement: AnnouncementRecord,
    origin: ParticleOriginSnapshot | null
  ) => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isPending = announcement.id.startsWith("opt-");

  return (
    <CmsAnimatedRow
      id={announcement.id}
      pending={isPending}
      className={`rounded-xl border bg-white p-4 transition-all ${
        isDragging
          ? "border-primary/45 opacity-60"
          : "border-primary/15 hover:border-primary/30"
      }`}
    >
      <VelocityTiltSurface
        draggable={canEdit && !isPending && !isReordering}
        onDragStart={() => onDragStart(announcement.id)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => onDrop(announcement.id)}
        onDragEnd={onDragEnd}
        className="flex flex-col sm:flex-row sm:items-start gap-3.5"
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          {canEdit && <DragHandle label={announcement.title} />}

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-label text-[10px] text-on-surface-muted tabular-nums">
                #{String(announcement.display_order ?? index + 1).padStart(2, "0")}
              </span>
              {announcement.is_new && (
                <span className="rounded-full bg-primary px-2 py-0.5 font-label text-[10px] uppercase text-on-primary">
                  NEW
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-label text-[10px] uppercase ${
                  announcement.is_published
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-700/20"
                    : "bg-amber-50 text-amber-900 border border-amber-700/25"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    announcement.is_published
                      ? "bg-emerald-600"
                      : "bg-amber-600"
                  }`}
                />
                {announcement.is_published ? "Published" : "Draft"}
              </span>
              <span className="text-xs text-on-surface-muted">
                {announcement.announced_date}
              </span>
              {announcement.team_name && (
                <span className="text-xs text-primary/80">
                  · {announcement.team_name}
                </span>
              )}
            </div>

            <h3 className="font-title text-base text-on-surface">
              {announcement.title}
            </h3>

            <p className="text-xs text-on-surface-muted leading-relaxed line-clamp-2">
              {announcement.description}
            </p>
          </div>
        </div>

        {canEdit && (
          <div
            className="flex items-center justify-end gap-1.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={index === 0 || isReordering || isPending}
              onClick={() => onMove(announcement.id, index)}
              aria-label={`Move ${announcement.title} up`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/15 bg-white text-xs text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer disabled:opacity-35"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={index === total - 1 || isReordering || isPending}
              onClick={() => onMove(announcement.id, index + 2)}
              aria-label={`Move ${announcement.title} down`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/15 bg-white text-xs text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer disabled:opacity-35"
            >
              ↓
            </button>

            <OriginContextMenu
              label={`Actions for ${announcement.title}`}
              items={[
                {
                  label: "Edit announcement",
                  onSelect: () => onEdit(announcement, "title"),
                },
                {
                  label: "Change date",
                  onSelect: () => onEdit(announcement, "date"),
                },
                {
                  label: "Edit description",
                  onSelect: () => onEdit(announcement, "description"),
                },
                {
                  label: announcement.is_published
                    ? "Move to Draft"
                    : "Publish now",
                  onSelect: () => onTogglePublished(announcement),
                },
                {
                  label: "Delete…",
                  danger: true,
                  dividerBefore: true,
                  onSelect: () => setConfirmDelete(true),
                },
              ]}
            />
          </div>
        )}
      </VelocityTiltSurface>

      {confirmDelete && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-800/20 bg-red-50/75 px-4 py-3">
          <p className="text-xs font-medium text-red-950">
            Hold to permanently delete &ldquo;{announcement.title}&rdquo;.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-warm-sand cursor-pointer"
            >
              Cancel
            </button>
            <HoldConfirmButton
              label="Hold to Delete"
              holdingLabel="Keep holding…"
              ariaLabel={`Hold to delete ${announcement.title}`}
              holdDurationMs={1000}
              className="border-red-800/35 bg-red-700 text-white hover:bg-red-800"
              onConfirm={(origin) => {
                setConfirmDelete(false);
                onDelete(announcement, origin);
              }}
            />
          </div>
        </div>
      )}
    </CmsAnimatedRow>
  );
}
