"use client";

import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { useRef, useState } from "react";
import { PrayerActionBar } from "@/components/prayer/PrayerActionBar";
import { PrayerContentRenderer } from "@/components/prayer/PrayerContentRenderer";
import {
  emitCrudParticles,
  snapshotElementCenter,
} from "@/components/ui/CrudParticles";
import type { PrayerRecord } from "@/lib/cms/types";
import {
  getGoogleDriveLinks,
  getPrayerWordCount,
  getReadingMinutes,
  prayerToPlainText,
} from "@/lib/prayers/helpers";
import { MOTION_EASINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface RippleItem {
  id: number;
  x: number;
  y: number;
}

interface PrayerCardProps {
  prayer: PrayerRecord;
  index: number;
  totalCount: number;
  isActive: boolean;
  isBookmarked: boolean;
  echoPulseKey: number;
  onToggleBookmark: (id: string) => void;
  onOpenDrivePreview: (url: string, title: string) => void;
  onNotify: (msg: string) => void;
}

export function PrayerCard({
  prayer,
  index,
  totalCount,
  isActive,
  isBookmarked,
  echoPulseKey,
  onToggleBookmark,
  onOpenDrivePreview,
  onNotify,
}: PrayerCardProps) {
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();
  const cardRef = useRef<HTMLElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const rippleIdRef = useRef(1);

  const [isFlipped, setIsFlipped] = useState(false);
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const [bookmarkJellyKey, setBookmarkJellyKey] = useState(0);

  // Swipe-action state (horizontal drag reveals Bookmark / Copy on touch & pointer)
  const swipeX = useMotionValue(0);
  const swipeStartRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  // Gentle 3D tilt following cursor (desktop only)
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const tiltY = useSpring(useTransform(rawX, [-0.5, 0.5], [-2.2, 2.2]), {
    stiffness: 180,
    damping: 24,
  });
  const tiltX = useSpring(useTransform(rawY, [-0.5, 0.5], [1.8, -1.8]), {
    stiffness: 180,
    damping: 24,
  });

  const num = String(prayer.display_order || index + 1).padStart(2, "0");
  const wordCount = getPrayerWordCount(prayer);
  const readingMinutes = getReadingMinutes(wordCount);
  const formatBadge =
    prayer.content_format === "gdrive_link"
      ? "DRIVE"
      : prayer.content_format === "plain_text"
        ? "TEXT"
        : "MARKDOWN";
  const driveLinks = prayer.gdrive_url
    ? getGoogleDriveLinks(prayer.gdrive_url)
    : null;

  // Pixel fill ratio representing position in the collection (8 crisp segments)
  const filledPixels = Math.max(
    1,
    Math.round(((index + 1) / Math.max(1, totalCount)) * 8)
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = surfaceRef.current;
    if (!el || prefersReducedMotion || isTouchDevice) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty("--spot-x", `${px.toFixed(1)}%`);
    el.style.setProperty("--spot-y", `${py.toFixed(1)}%`);

    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const handleRipple = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, a, iframe")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const id = rippleIdRef.current++;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setRipples((prev) => [...prev.slice(-2), { id, x, y }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== id));
    }, 700);
  };

  const triggerBookmark = (originEl?: HTMLElement | null) => {
    onToggleBookmark(prayer.id);
    setBookmarkJellyKey((k) => k + 1);
    emitCrudParticles(
      isBookmarked ? "update" : "create",
      snapshotElementCenter(originEl ?? cardRef.current)
    );
  };

  const triggerQuickCopy = async () => {
    try {
      await navigator.clipboard.writeText(prayerToPlainText(prayer));
      emitCrudParticles("create", snapshotElementCenter(cardRef.current));
      onNotify(`Copied “${prayer.prayer_name}”`);
    } catch {
      onNotify("Could not copy automatically.");
    }
  };

  // Swipe handlers (only on touch or deliberate horizontal drags)
  const onSwipeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, a")) return;
    swipeStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      active: e.pointerType === "touch",
    };
  };

  const onSwipeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!swipeStartRef.current.active) return;
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dx) < 12) {
      swipeStartRef.current.active = false;
      animate(swipeX, 0, { type: "spring", stiffness: 360, damping: 30 });
      return;
    }
    const damped = Math.max(-96, Math.min(96, dx * 0.72));
    swipeX.set(damped);
  };

  const onSwipeEnd = () => {
    if (!swipeStartRef.current.active) return;
    swipeStartRef.current.active = false;
    const current = swipeX.get();
    if (current > 60) {
      triggerBookmark();
    } else if (current < -60) {
      void triggerQuickCopy();
    }
    animate(swipeX, 0, { type: "spring", stiffness: 360, damping: 28 });
  };

  return (
    <article
      ref={cardRef}
      id={`prayer-${prayer.slug}`}
      data-prayer-id={prayer.id}
      data-prayer-slug={prayer.slug}
      data-prayer-title={prayer.prayer_name}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="prayer-card-wrap scroll-mt-28 relative rounded-deck overflow-visible"
    >
      {/* Swipe underlay hints (mobile/touch reveal) */}
      <div
        aria-hidden="true"
        className="md:hidden absolute inset-0 rounded-deck overflow-hidden flex items-center justify-between px-5 pointer-events-none bg-warm-sand/85 border border-primary/15"
      >
        <span className="font-label text-[10px] uppercase text-primary font-semibold">
          {isBookmarked ? "Remove Bookmark" : "Bookmark ★"}
        </span>
        <span className="font-label text-[10px] uppercase text-on-surface font-semibold">
          Copy Text
        </span>
      </div>

      <motion.div
        style={
          prefersReducedMotion
            ? { x: swipeX }
            : {
                x: swipeX,
                rotateX: tiltX,
                rotateY: tiltY,
                transformStyle: "preserve-3d",
              }
        }
        key={`echo-${echoPulseKey}`}
        className={`prayer-flip-scene relative rounded-deck ${
          echoPulseKey > 0 ? "prayer-echo-pulse" : ""
        }`}
      >
        {/* Active SVG border draw overlay */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[1px] w-[calc(100%+2px)] h-[calc(100%+2px)] z-20"
          preserveAspectRatio="none"
        >
          <motion.rect
            x="1"
            y="1"
            width="calc(100% - 2px)"
            height="calc(100% - 2px)"
            rx="28"
            ry="28"
            fill="none"
            stroke="#6F4E37"
            strokeWidth="1.4"
            initial={false}
            animate={{
              pathLength: isActive ? 1 : 0,
              opacity: isActive ? 0.52 : 0,
            }}
            transition={{
              duration: prefersReducedMotion ? 0.15 : 0.72,
              ease: MOTION_EASINGS.reveal,
            }}
          />
        </svg>

        <div
          className={`prayer-flip-inner relative ${
            isFlipped ? "is-flipped" : ""
          }`}
        >
          {/* FRONT FACE — Reading View */}
          <div
            ref={surfaceRef}
            onClick={handleRipple}
            onPointerDown={onSwipeStart}
            onPointerMove={onSwipeMove}
            onPointerUp={onSwipeEnd}
            onPointerCancel={onSwipeEnd}
            className="prayer-flip-face prayer-card-surface relative rounded-deck p-6 sm:p-8 lg:p-10 overflow-hidden"
          >
            {/* Pointer spotlight overlay */}
            <div
              aria-hidden="true"
              className="prayer-spotlight pointer-events-none absolute inset-0 rounded-deck"
            />

            {/* Corner peel fold */}
            <div aria-hidden="true" className="prayer-peel-corner" />

            {/* Click ripple rings */}
            {ripples.map((r) => (
              <span
                key={r.id}
                aria-hidden="true"
                className="prayer-ripple-ring"
                style={{ left: r.x, top: r.y }}
              />
            ))}

            {/* Card Header */}
            <div className="relative z-10 flex items-start justify-between gap-4 border-b border-primary/15 pb-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-label text-label-xs uppercase text-on-surface-muted tabular-nums">
                    {num}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-primary/35" aria-hidden="true" />
                  <span className="inline-flex items-center rounded-full border border-primary/20 bg-warm-sand/65 px-2.5 py-0.5 font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                    {formatBadge}
                  </span>
                  {wordCount > 0 && (
                    <span className="font-meta text-[11px] text-on-surface-muted tabular-nums">
                      ~{readingMinutes} min read
                    </span>
                  )}
                </div>

                <h2 className="mt-2 font-display text-[clamp(1.625rem,3vw,2.25rem)] leading-[1.12] text-on-surface text-balance">
                  {prayer.prayer_name}
                </h2>

                {prayer.excerpt && (
                  <p className="mt-2 font-display italic text-body-md text-on-surface-muted text-pretty max-w-[60ch]">
                    {prayer.excerpt}
                  </p>
                )}

                {/* Pixel fill progress indicator */}
                <div
                  className="mt-3.5 inline-flex items-center gap-1"
                  aria-label={`Prayer ${index + 1} of ${totalCount}`}
                >
                  {Array.from({ length: 8 }).map((_, pIdx) => (
                    <span
                      key={pIdx}
                      className={`h-1.5 w-3 rounded-[2px] transition-colors duration-300 ${
                        pIdx < filledPixels
                          ? "bg-primary/70"
                          : "bg-primary/15"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Jelly Bookmark Toggle */}
              <motion.button
                key={`bm-${bookmarkJellyKey}`}
                type="button"
                onClick={(e) => triggerBookmark(e.currentTarget)}
                aria-pressed={isBookmarked}
                aria-label={
                  isBookmarked
                    ? `Remove bookmark for ${prayer.prayer_name}`
                    : `Bookmark ${prayer.prayer_name}`
                }
                animate={
                  bookmarkJellyKey > 0 && !prefersReducedMotion
                    ? {
                        scaleX: [1, 1.24, 0.88, 1.08, 1],
                        scaleY: [1, 0.82, 1.16, 0.94, 1],
                      }
                    : { scaleX: 1, scaleY: 1 }
                }
                transition={{ duration: 0.48, ease: MOTION_EASINGS.reveal }}
                className={`cms-btn-press relative shrink-0 w-11 h-11 rounded-2xl border flex items-center justify-center cursor-pointer transition-colors ${
                  isBookmarked
                    ? "bg-primary text-on-primary border-primary shadow-[0_8px_20px_-8px_rgba(111,78,55,0.45)]"
                    : "bg-soft-white/85 text-on-surface-muted border-primary/25 hover:text-primary hover:bg-warm-sand"
                }`}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill={isBookmarked ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
                </svg>
              </motion.button>
            </div>

            {/* Prayer Body */}
            <div className="relative z-10 mt-6 mb-7 select-text">
              <PrayerContentRenderer
                format={prayer.content_format}
                content={prayer.prayer_content}
                gdriveUrl={prayer.gdrive_url}
              />
            </div>

            {/* Action Bar */}
            <div className="relative z-10">
              <PrayerActionBar
                prayer={prayer}
                onOpenDrivePreview={onOpenDrivePreview}
                onNotify={onNotify}
              />
            </div>
          </div>

          {/* BACK FACE — Details, Source & Quick Links */}
          <div className="prayer-flip-face prayer-flip-back prayer-card-surface absolute inset-0 rounded-deck p-6 sm:p-8 lg:p-10 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-start justify-between gap-4 border-b border-primary/15 pb-4">
                <div>
                  <span className="font-label text-label-xs uppercase text-on-surface-muted">
                    PRAYER DETAILS · {num}
                  </span>
                  <h3 className="mt-1 font-display text-2xl text-on-surface">
                    {prayer.prayer_name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsFlipped(false)}
                  className="cms-btn-press rounded-xl border border-primary/25 bg-soft-white/90 px-3.5 py-2 font-label text-[11px] uppercase text-on-surface hover:bg-warm-sand cursor-pointer"
                >
                  ← Read
                </button>
              </div>

              <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-primary/15 bg-warm-off-white/70 p-4">
                  <dt className="font-label text-[10px] uppercase text-on-surface-muted">
                    Format
                  </dt>
                  <dd className="mt-1 font-title text-lg text-on-surface">
                    {formatBadge}
                  </dd>
                </div>
                <div className="rounded-2xl border border-primary/15 bg-warm-off-white/70 p-4">
                  <dt className="font-label text-[10px] uppercase text-on-surface-muted">
                    Words
                  </dt>
                  <dd className="mt-1 font-title text-lg text-on-surface tabular-nums">
                    {wordCount}
                  </dd>
                </div>
                <div className="rounded-2xl border border-primary/15 bg-warm-off-white/70 p-4">
                  <dt className="font-label text-[10px] uppercase text-on-surface-muted">
                    Read Time
                  </dt>
                  <dd className="mt-1 font-title text-lg text-on-surface tabular-nums">
                    ~{readingMinutes} min
                  </dd>
                </div>
              </dl>

              <div className="mt-6 rounded-2xl border border-primary/15 bg-warm-sand/40 p-5 space-y-2">
                <span className="font-label text-[10px] uppercase text-on-surface-muted block">
                  Permalink
                </span>
                <code className="block font-meta text-xs text-on-surface break-all">
                  /prayers?prayer={prayer.slug}
                </code>
              </div>

              {driveLinks && (
                <div className="mt-4 rounded-2xl border border-primary/15 bg-pale-lavender/35 p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-label text-[10px] uppercase text-on-surface-muted block">
                      Google Drive Source
                    </span>
                    <p className="mt-0.5 text-xs text-on-surface">
                      View inline preview, open in Drive, or download directly.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenDrivePreview(
                          prayer.gdrive_url as string,
                          prayer.prayer_name
                        )
                      }
                      className="cms-btn-press rounded-xl bg-primary text-on-primary px-3.5 py-2 font-label text-[10px] uppercase cursor-pointer"
                    >
                      Preview
                    </button>
                    <a
                      href={driveLinks.viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cms-btn-press rounded-xl border border-primary/25 bg-soft-white px-3.5 py-2 font-label text-[10px] uppercase text-on-surface"
                    >
                      Open ↗
                    </a>
                    {driveLinks.downloadUrl && (
                      <a
                        href={driveLinks.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cms-btn-press rounded-xl border border-primary/25 bg-soft-white px-3.5 py-2 font-label text-[10px] uppercase text-on-surface"
                      >
                        Download ↓
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-primary/15 flex items-center justify-between">
              <span className="font-meta text-xs text-on-surface-muted">
                Tip: Highlight any line in reading view to quote it.
              </span>
              <button
                type="button"
                onClick={() => setIsFlipped(false)}
                className="cms-btn-press font-label text-[11px] uppercase text-on-surface underline underline-offset-4 cursor-pointer"
              >
                Flip back
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </article>
  );
}
