"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  emitCrudParticles,
  snapshotElementCenter,
} from "@/components/ui/CrudParticles";
import type { GalleryMediaType, TeamRecord } from "@/lib/cms/types";

/* -------------------------------------------------------------------------- */
/* 1. Tab Pill Glide — Media Type Selection (initially null)                  */
/* -------------------------------------------------------------------------- */
export function MediaTypePillSwitch({
  value,
  canManageImages,
  canManageVideos,
  onChange,
}: {
  value: GalleryMediaType | null;
  canManageImages: boolean;
  canManageVideos: boolean;
  onChange: (next: GalleryMediaType) => void;
}) {
  const prefersReduced = useReducedMotion();

  const options: Array<{
    key: GalleryMediaType;
    label: string;
    enabled: boolean;
    icon: "photo" | "video";
  }> = [
    { key: "photo", label: "Photo", enabled: canManageImages, icon: "photo" },
    {
      key: "video",
      label: "Video / Instagram Reel",
      enabled: canManageVideos,
      icon: "video",
    },
  ];

  const visible = options.filter((o) => o.enabled);

  return (
    <div
      role="radiogroup"
      aria-label="Choose media type"
      className="inline-flex w-full sm:w-auto flex-col sm:flex-row rounded-xl border border-primary/20 bg-[#FAF7F2] p-1 gap-1"
    >
      {visible.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.key)}
            className={`relative flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
              active
                ? "text-on-primary"
                : "text-on-surface-muted hover:text-on-surface"
            }`}
          >
            {active && (
              <motion.span
                layoutId="gallery-media-type-pill"
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 420, damping: 32 }
                }
                className="absolute inset-0 rounded-lg bg-primary shadow-xs"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2">
              {opt.icon === "photo" ? (
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
              ) : (
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <polygon points="23 7 16 12 23 17 23 7" />
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                </svg>
              )}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Toggle Squash — Publish Immediately Switch                              */
/* -------------------------------------------------------------------------- */
export function PublishImmediatelySwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [squashing, setSquashing] = useState(false);

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = !checked;
    setSquashing(true);
    setTimeout(() => setSquashing(false), 260);
    if (next && !prefersReduced) {
      emitCrudParticles("create", snapshotElementCenter(e.currentTarget));
    }
    onChange(next);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={handleToggle}
      className={`flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
        checked
          ? "border-emerald-700/35 bg-emerald-50/70"
          : "border-primary/18 bg-[#FAF7F2]/60 hover:border-primary/30"
      }`}
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-on-surface">
            Publish immediately
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-label text-[10px] uppercase tracking-wider ${
              checked
                ? "bg-emerald-700 text-white"
                : "bg-[#EFE7DD] text-on-surface-muted"
            }`}
          >
            {checked ? "Live" : "Draft"}
          </span>
        </div>
        <p className="text-xs text-on-surface-muted">
          Make this entry visible in the public gallery once saved.
        </p>
      </div>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 ${
          checked
            ? "border-emerald-700 bg-emerald-700"
            : "border-primary/25 bg-[#E6DDD3]"
        }`}
      >
        <motion.span
          animate={
            prefersReduced
              ? { x: checked ? 22 : 3 }
              : {
                  x: checked ? 22 : 3,
                  scaleX: squashing ? 1.24 : 1,
                  scaleY: squashing ? 0.84 : 1,
                }
          }
          transition={
            prefersReduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 520, damping: 28 }
          }
          className="inline-block h-5 w-5 rounded-full bg-white shadow-sm"
        />
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Origin-Aware Menu — Team Selector (initially null)                      */
/* -------------------------------------------------------------------------- */
export function OriginTeamSelector({
  value,
  allowedTeams,
  isSuperAdmin,
  onChange,
}: {
  value: string; // "" = null/unselected, "__general__" = General, or team UUID
  allowedTeams: Pick<TeamRecord, "id" | "name">[];
  isSuperAdmin: boolean;
  onChange: (next: string) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("top left");
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const selectedLabel =
    value === "__general__"
      ? "General / All Teams (Council)"
      : allowedTeams.find((t) => t.id === value)?.name ?? "";

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const pctX = rect.width > 0 ? Math.round((clickX / rect.width) * 100) : 50;
    const nearBottom = window.innerHeight - rect.bottom < 220;
    setOrigin(`${pctX}% ${nearBottom ? "100%" : "0%"}`);
    setOpen((o) => !o);
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={handleToggle}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-primary/25 bg-white px-3.5 text-left text-sm transition-colors hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/25 cursor-pointer ${
          selectedLabel ? "text-on-surface" : "text-on-surface-muted"
        }`}
      >
        <span className="truncate">{selectedLabel || "Select a team"}</span>
        <svg
          className={`h-4 w-4 shrink-0 text-on-surface-muted transition-transform ${
            open ? "rotate-180" : ""
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label="Team options"
            initial={prefersReduced ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: origin }}
            className="absolute left-0 right-0 z-40 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-primary/20 bg-white p-1 shadow-lg"
          >
            {value && (
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left text-xs text-on-surface-muted hover:bg-[#FAF7F2] cursor-pointer"
                >
                  Clear team selection
                </button>
              </li>
            )}
            {isSuperAdmin && (
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected={value === "__general__"}
                  onClick={() => {
                    onChange("__general__");
                    setOpen(false);
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                    value === "__general__"
                      ? "bg-[#FAF5EE] text-primary"
                      : "text-on-surface hover:bg-[#FAF7F2]"
                  }`}
                >
                  General / All Teams (Council)
                </button>
              </li>
            )}
            {allowedTeams.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={value === t.id}
                  onClick={() => {
                    onChange(t.id);
                    setOpen(false);
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                    value === t.id
                      ? "bg-[#FAF5EE] text-primary"
                      : "text-on-surface hover:bg-[#FAF7F2]"
                  }`}
                >
                  {t.name}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Magnetic + Button-to-Progress Save Button                               */
/* -------------------------------------------------------------------------- */
export type SaveButtonPhase = "idle" | "loading" | "success" | "error";

export function MagneticSaveButton({
  phase,
  idleLabel,
  disabled = false,
  onClick,
}: {
  phase: SaveButtonPhase;
  idleLabel: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const prefersReduced = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const isTouchRef = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      isTouchRef.current = window.matchMedia("(pointer: coarse)").matches;
    }
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReduced || isTouchRef.current || disabled || phase === "loading")
      return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
    setOffset({ x: dx, y: dy });
  };

  const resetOffset = () => setOffset({ x: 0, y: 0 });

  return (
    <motion.button
      type="submit"
      disabled={disabled || phase === "loading"}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetOffset}
      animate={
        prefersReduced ? undefined : { x: offset.x, y: offset.y }
      }
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
      className={`inline-flex h-11 w-full sm:w-auto sm:min-w-[168px] items-center justify-center gap-2 rounded-xl px-6 text-xs font-medium uppercase tracking-wider transition-colors cursor-pointer disabled:cursor-not-allowed ${
        phase === "success"
          ? "bg-emerald-700 text-white"
          : phase === "error"
          ? "bg-red-700 text-white"
          : "bg-primary text-on-primary hover:bg-primary/90 disabled:opacity-50"
      }`}
    >
      {phase === "loading" && (
        <>
          <svg
            className="h-4 w-4 animate-spin"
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
              className="opacity-85"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          <span>Saving…</span>
        </>
      )}
      {phase === "success" && (
        <>
          <motion.svg
            initial={prefersReduced ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </motion.svg>
          <span>Saved</span>
        </>
      )}
      {(phase === "idle" || phase === "error") && <span>{idleLabel}</span>}
    </motion.button>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Skeleton Handoff Placeholder                                            */
/* -------------------------------------------------------------------------- */
export function GalleryEntriesSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-hidden="true">
      {[1, 2, 3, 4].map((idx) => (
        <div
          key={idx}
          className="rounded-xl border border-primary/12 bg-white p-4 flex items-start gap-4"
        >
          <div className="h-20 w-24 rounded-lg cms-skeleton-shimmer shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="flex gap-2">
              <div className="h-4 w-14 rounded-full cms-skeleton-shimmer" />
              <div className="h-4 w-20 rounded-full cms-skeleton-shimmer" />
            </div>
            <div className="h-4 w-3/4 rounded-md cms-skeleton-shimmer" />
            <div className="h-3 w-1/2 rounded-md cms-skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}
