"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  CmsAnimatedRow,
  HoldConfirmButton,
} from "@/components/admin/CmsUiPrimitives";
import { VelocityTiltSurface } from "@/components/ui/VelocityTilt";
import type { ParticleOriginSnapshot } from "@/components/ui/CrudParticles";
import type { GalleryItemRecord } from "@/lib/cms/types";

export function GalleryEntryCard({
  item,
  index,
  total,
  isDragging,
  isReordering,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMove,
  onPreview,
  onEdit,
  onTogglePublished,
  onDelete,
}: {
  item: GalleryItemRecord;
  index: number;
  total: number;
  isDragging: boolean;
  isReordering: boolean;
  onDragStart: (id: string) => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  onDrop: (targetId: string) => void;
  onDragEnd: () => void;
  onMove: (id: string, targetOrder: number) => void;
  onPreview: (item: GalleryItemRecord) => void;
  onEdit: (item: GalleryItemRecord) => void;
  onTogglePublished: (item: GalleryItemRecord) => void;
  onDelete: (
    item: GalleryItemRecord,
    origin: ParticleOriginSnapshot | null
  ) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuOrigin, setMenuOrigin] = useState("top right");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isPending = item.id.startsWith("opt-");

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  const toggleMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nearBottom = window.innerHeight - rect.bottom < 200;
    setMenuOrigin(nearBottom ? "bottom right" : "top right");
    setMenuOpen((o) => !o);
  };

  return (
    <CmsAnimatedRow
      id={item.id}
      pending={isPending}
      className={`rounded-2xl border bg-white p-4 sm:p-5 lg:p-6 transition-all ${
        isDragging
          ? "border-primary/50 opacity-60 scale-[0.99]"
          : "border-primary/15 hover:border-primary/30 hover:shadow-[0_8px_24px_-16px_rgba(111,78,55,0.22)]"
      }`}
    >
      <VelocityTiltSurface
        draggable={!isPending && !isReordering}
        onDragStart={() => onDragStart(item.id)}
        onDragOver={onDragOver}
        onDrop={() => onDrop(item.id)}
        onDragEnd={onDragEnd}
        className="flex flex-col sm:flex-row sm:items-stretch gap-4 sm:gap-6"
      >
        {/* Left Column: Hierarchy, Content & Actions */}
        <div className="order-2 sm:order-1 min-w-0 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            {/* Meta Row */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                title="Drag to reorder"
                aria-label={`Drag handle for ${item.title}`}
                className="-ml-1 flex h-7 w-5 cursor-grab items-center justify-center rounded-md text-on-surface-muted/60 hover:bg-[#FAF7F2] hover:text-on-surface active:cursor-grabbing"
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

              <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-md bg-[#F2EAE0] px-1.5 font-label text-[11px] font-medium text-on-surface-muted tabular-nums">
                #{String(item.display_order).padStart(2, "0")}
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-[10px] uppercase tracking-wider ${
                  item.media_type === "photo"
                    ? "bg-[#F3ECE4] text-[#5B3E2B]"
                    : "bg-[#EFEAF5] text-[#4C3D6B]"
                }`}
              >
                {item.media_type === "photo" ? "Photo" : "Video"}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label text-[10px] uppercase tracking-wider ${
                  item.is_published
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-700/20"
                    : "bg-amber-50 text-amber-900 border border-amber-700/25"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    item.is_published ? "bg-emerald-600" : "bg-amber-600"
                  }`}
                />
                {item.is_published ? "Published" : "Draft"}
              </span>
            </div>

            {/* Title, Caption & Team/Date */}
            <div className="space-y-1.5">
              <h3 className="font-display text-xl text-on-surface leading-snug break-words">
                {item.title}
              </h3>

              {item.caption && (
                <p className="text-sm text-on-surface-muted leading-relaxed line-clamp-2 break-words">
                  {item.caption}
                </p>
              )}

              <p className="text-xs text-on-surface-muted flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5">
                <span>{item.captured_date}</span>
                {item.team_name && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-primary/85">
                      {item.team_name}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Bottom Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-primary/10 pt-3">
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={index === 0 || isReordering || isPending}
                onClick={() => onMove(item.id, index)}
                aria-label={`Move ${item.title} up`}
                title="Move up"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/15 bg-white text-xs text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                ↑
              </button>
              <button
                type="button"
                disabled={index === total - 1 || isReordering || isPending}
                onClick={() => onMove(item.id, index + 2)}
                aria-label={`Move ${item.title} down`}
                title="Move down"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/15 bg-white text-xs text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                ↓
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => onPreview(item)}
                className="cms-btn-press rounded-lg border border-primary/20 bg-white px-3 h-8 text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
              >
                Preview
              </button>

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label={`More actions for ${item.title}`}
                  onClick={toggleMenu}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-white text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer"
                >
                  ⋯
                </button>

                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      role="menu"
                      initial={
                        prefersReduced ? false : { opacity: 0, scale: 0.92 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        prefersReduced
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.94 }
                      }
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      style={{ transformOrigin: menuOrigin }}
                      className="absolute right-0 z-40 mt-1.5 w-44 rounded-xl border border-primary/20 bg-white p-1 shadow-lg"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onEdit(item);
                        }}
                        className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
                      >
                        Edit details
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onTogglePublished(item);
                        }}
                        className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
                      >
                        {item.is_published ? "Move to Draft" : "Publish entry"}
                      </button>
                      <div className="my-1 border-t border-primary/10" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          setConfirmDelete(true);
                        }}
                        className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        Delete…
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Large Clean Media Thumbnail */}
        <button
          type="button"
          onClick={() => onPreview(item)}
          aria-label={`Preview ${item.title}`}
          className="order-1 sm:order-2 relative aspect-[16/10] sm:aspect-[4/3] w-full sm:w-48 md:w-56 lg:w-64 shrink-0 overflow-hidden rounded-xl border border-primary/12 bg-[#FAF7F2] cursor-pointer group self-center sm:self-stretch"
        >
          {item.media_type === "photo" && item.photo_url ? (
            <Image
              src={item.photo_url}
              alt={item.alt_text || item.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 224px, 256px"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : item.media_type === "photo" ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-primary/70">
              <svg
                className="h-7 w-7"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span className="font-label text-[11px] uppercase tracking-wider">
                Photo Album
              </span>
            </div>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F2EEF8] to-[#E5DDF1] text-[#4C3D6B]">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-xs transition-transform duration-200 group-hover:scale-105">
                <svg
                  className="h-5 w-5 translate-x-0.5"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <polygon points="8 5 19 12 8 19 8 5" />
                </svg>
              </span>
              <span className="font-label text-[10px] uppercase tracking-wider">
                Instagram Video
              </span>
            </div>
          )}
        </button>
      </VelocityTiltSurface>

      {/* Hold-to-Confirm Delete Panel */}
      {confirmDelete && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-800/20 bg-red-50/75 px-4 py-3">
          <p className="text-xs font-medium text-red-950">
            Hold to permanently delete &ldquo;{item.title}&rdquo;.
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
              ariaLabel={`Hold to permanently delete ${item.title}`}
              holdDurationMs={1000}
              className="border-red-800/35 bg-red-700 text-white hover:bg-red-800"
              onConfirm={(origin) => {
                setConfirmDelete(false);
                onDelete(item, origin);
              }}
            />
          </div>
        </div>
      )}
    </CmsAnimatedRow>
  );
}
