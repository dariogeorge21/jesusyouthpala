"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CmsContentCrossfade,
  HoldConfirmButton,
} from "@/components/admin/CmsUiPrimitives";
import { Reveal } from "@/components/motion/Reveal";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";
import { DrivePreviewModal } from "@/components/prayer/DrivePreviewModal";
import { FloatingSelectionToolbar } from "@/components/prayer/FloatingSelectionToolbar";
import { PrayerCard } from "@/components/prayer/PrayerCard";
import { PrayersFloatingSidebar } from "@/components/prayer/PrayersFloatingSidebar";
import type { PrayerRecord } from "@/lib/cms/types";
import { MOTION_EASINGS, MOTION_STAGGER } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

const BOOKMARKS_KEY = "jy_pala_bookmarked_prayers";

type FilterMode = "all" | "reading" | "drive" | "bookmarked";

function TextRollNumber({ value }: { value: number }) {
  const { prefersReducedMotion } = useMotionPrefs();
  const formatted = String(value).padStart(2, "0");
  return (
    <span className="relative inline-flex h-[1.15em] overflow-hidden align-bottom tabular-nums">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={formatted}
          initial={
            prefersReducedMotion ? { opacity: 0 } : { y: "70%", opacity: 0 }
          }
          animate={{ y: "0%", opacity: 1 }}
          exit={
            prefersReducedMotion ? { opacity: 0 } : { y: "-70%", opacity: 0 }
          }
          transition={{ duration: 0.28, ease: MOTION_EASINGS.reveal }}
          className="inline-block leading-[1.15]"
        >
          {formatted}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const CONFETTI_PIECES = [
  { x: -58, y: -42, rot: -35, color: "#6F4E37" },
  { x: -34, y: -64, rot: 22, color: "#D9CBBF" },
  { x: -12, y: -56, rot: -18, color: "#10B981" },
  { x: 16, y: -68, rot: 40, color: "#C99660" },
  { x: 38, y: -50, rot: -28, color: "#6F4E37" },
  { x: 60, y: -38, rot: 32, color: "#E6E0F0" },
  { x: -46, y: -18, rot: 52, color: "#C99660" },
  { x: 48, y: -16, rot: -45, color: "#10B981" },
] as const;

export function PrayersLibraryView({ prayers }: { prayers: PrayerRecord[] }) {
  const { scrollTo } = useSmoothScroll();
  const { prefersReducedMotion } = useMotionPrefs();

  const listContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activePrayerId, setActivePrayerId] = useState<string | null>(
    prayers[0]?.id ?? null
  );
  const [scrollProgress, setScrollProgress] = useState(0);
  const [echoById, setEchoById] = useState<Record<string, number>>({});
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);
  const [overscrollY, setOverscrollY] = useState(0);

  // Hydrate bookmarks from localStorage safely after mount
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(BOOKMARKS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const validIds = new Set(prayers.map((p) => p.id));
            setBookmarkedIds(
              parsed.filter(
                (id): id is string => typeof id === "string" && validIds.has(id)
              )
            );
          }
        }
      } catch {
        // ignore storage errors
      }
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [prayers]);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastMsg(null);
    }, 2800);
  }, []);

  const persistBookmarks = useCallback((next: string[]) => {
    setBookmarkedIds(next);
    try {
      window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleBookmark = useCallback(
    (id: string) => {
      setBookmarkedIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
        try {
          window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        const target = prayers.find((p) => p.id === id);
        if (exists) {
          showToast(
            target
              ? `Removed bookmark for “${target.prayer_name}”`
              : "Bookmark removed"
          );
        } else {
          showToast(
            target
              ? `Bookmarked “${target.prayer_name}”`
              : "Prayer bookmarked"
          );
          if (next.length === 1 || next.length % 3 === 0) {
            setConfettiKey((k) => k + 1);
          }
        }
        return next;
      });
    },
    [prayers, showToast]
  );

  const handleClearBookmarks = useCallback(() => {
    persistBookmarks([]);
    if (filterMode === "bookmarked") {
      setFilterMode("all");
    }
    showToast("All bookmarks cleared.");
  }, [persistBookmarks, filterMode, showToast]);

  const bookmarkedPrayers = useMemo(
    () => prayers.filter((p) => bookmarkedIds.includes(p.id)),
    [prayers, bookmarkedIds]
  );

  const filteredPrayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return prayers.filter((p) => {
      if (filterMode === "drive" && p.content_format !== "gdrive_link" && !p.gdrive_url) {
        return false;
      }
      if (filterMode === "reading" && p.content_format === "gdrive_link") {
        return false;
      }
      if (filterMode === "bookmarked" && !bookmarkedIds.includes(p.id)) {
        return false;
      }
      if (!q) return true;
      return (
        p.prayer_name.toLowerCase().includes(q) ||
        (p.excerpt ?? "").toLowerCase().includes(q) ||
        (p.prayer_content ?? "").toLowerCase().includes(q)
      );
    });
  }, [prayers, filterMode, searchQuery, bookmarkedIds]);

  const jumpToPrayer = useCallback(
    (prayer: PrayerRecord) => {
      const currentlyVisible = filteredPrayers.some((p) => p.id === prayer.id);
      if (!currentlyVisible) {
        setFilterMode("all");
        setSearchQuery("");
      }

      window.requestAnimationFrame(() => {
        scrollTo(`#prayer-${prayer.slug}`);
        setActivePrayerId(prayer.id);
        setEchoById((prev) => ({
          ...prev,
          [prayer.id]: (prev[prayer.id] ?? 0) + 1,
        }));
      });
    },
    [filteredPrayers, scrollTo]
  );

  // Deep-link ?prayer=<slug> support
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("prayer");
    if (!slug) return;
    const target = prayers.find((p) => p.slug === slug);
    if (!target) return;
    const timer = window.setTimeout(() => {
      jumpToPrayer(target);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [prayers, jumpToPrayer]);

  // Automatic Scroll-Spy + Liquid Progress Tracking
  useEffect(() => {
    if (filteredPrayers.length === 0) return;

    const handleScroll = () => {
      const container = listContainerRef.current;
      if (!container) return;

      const cRect = container.getBoundingClientRect();
      const maxScroll = Math.max(1, container.scrollHeight - window.innerHeight * 0.5);
      const passed = Math.max(0, window.innerHeight * 0.38 - cRect.top);
      setScrollProgress(Math.max(0, Math.min(1, passed / maxScroll)));

      // Determine the prayer currently occupying the upper-mid reading band
      // so the instant prayer N ends, sidebar seamlessly transitions to N+1.
      const triggerY = window.innerHeight * 0.36;
      let nextActive: string | null = filteredPrayers[0]?.id ?? null;

      for (const prayer of filteredPrayers) {
        const el = document.getElementById(`prayer-${prayer.slug}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerY) {
          nextActive = prayer.id;
        } else {
          break;
        }
      }

      if (nextActive) {
        setActivePrayerId(nextActive);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [filteredPrayers]);

  // Subtle Elastic Overscroll resistance at top/bottom bounds
  useEffect(() => {
    if (prefersReducedMotion) return;
    let resetTimer: number | null = null;

    const onWheel = (e: WheelEvent) => {
      const atTop = window.scrollY <= 1 && e.deltaY < -12;
      const maxY =
        document.documentElement.scrollHeight - window.innerHeight - 1;
      const atBottom = window.scrollY >= maxY && e.deltaY > 12;

      if (!atTop && !atBottom) return;
      const pull = Math.max(-24, Math.min(24, -e.deltaY * 0.14));
      setOverscrollY(pull);
      if (resetTimer !== null) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => setOverscrollY(0), 180);
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      if (resetTimer !== null) window.clearTimeout(resetTimer);
    };
  }, [prefersReducedMotion]);

  const driveCount = useMemo(
    () =>
      prayers.filter(
        (p) => p.content_format === "gdrive_link" || Boolean(p.gdrive_url)
      ).length,
    [prayers]
  );

  const hasFiltersActive = searchQuery.trim().length > 0 || filterMode !== "all";

  return (
    <CmsContentCrossfade>
      <main className="relative w-full gallery-page-bg text-on-surface min-h-[75vh] pb-28 lg:pb-24">
        {/* Custom Vertically-Centered Cut Desktop Sidebar + Notion Brown Indicators */}
        <PrayersFloatingSidebar
          allPrayers={prayers}
          bookmarkedPrayers={bookmarkedPrayers}
          activePrayerId={activePrayerId}
          scrollProgress={scrollProgress}
          onSelectPrayer={jumpToPrayer}
        />

        {/* Floating Selection Toolbar when highlighting prayer text */}
        <FloatingSelectionToolbar
          containerRef={listContainerRef}
          onCopied={showToast}
        />

        {/* Subtle bookmark milestone confetti burst */}
        <AnimatePresence>
          {confettiKey > 0 && !prefersReducedMotion && (
            <div
              key={`confetti-${confettiKey}`}
              aria-hidden="true"
              className="pointer-events-none fixed left-1/2 bottom-20 z-[75]"
            >
              {CONFETTI_PIECES.map((piece, idx) => (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.7, rotate: 0 }}
                  animate={{
                    x: piece.x,
                    y: piece.y,
                    opacity: 0,
                    scale: 1,
                    rotate: piece.rot,
                  }}
                  transition={{ duration: 0.85, ease: MOTION_EASINGS.reveal }}
                  style={{ backgroundColor: piece.color }}
                  className="absolute block w-2 h-2 rounded-[2px]"
                />
              ))}
            </div>
          )}
        </AnimatePresence>

        {/* Page Content Wrapper (gentle right-balanced padding on desktop for cut sidebar) */}
        <motion.div
          animate={{ y: overscrollY }}
          transition={{ type: "spring", stiffness: 280, damping: 24 }}
          className="w-full max-w-[1040px] mx-auto px-5 md:px-12 lg:pl-28 xl:pl-20 lg:pr-12 pt-10 md:pt-14 lg:pt-16"
        >
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="font-label text-label-sm text-on-surface-muted flex items-center gap-gutter-sm"
          >
            <Link
              href="/"
              className="hover:text-on-surface transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-xs"
            >
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href="/#prayer-corner"
              className="hover:text-on-surface transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-xs"
            >
              Prayer Corner
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-on-surface">Prayers</span>
          </nav>

          {/* Editorial Opener */}
          <header className="mt-gutter-lg border-b border-primary/25 pb-10">
            <Reveal direction="fade" delay={0}>
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                PRAYERS OF THE CHURCH · TREASURY
              </span>
            </Reveal>

            <Reveal direction="up" delay={0.04}>
              <h1 className="mt-gutter-md font-display text-[clamp(2.6rem,5.8vw,4.75rem)] leading-[0.98] tracking-[-1.8px] text-on-surface text-balance">
                Words to <em className="italic">pray</em> by.
              </h1>
            </Reveal>

            <Reveal direction="up" delay={MOTION_STAGGER.default}>
              <p className="mt-gutter-md font-body text-body-md text-on-surface-muted max-w-[56ch] text-pretty">
                Read, copy, download as plain text, bookmark your favorites, or
                preview linked Google Drive prayer documents anytime.
              </p>
            </Reveal>

            {/* Live Stats Row */}
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 font-label text-label-xs uppercase text-on-surface-muted">
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl text-on-surface leading-none">
                  <TextRollNumber value={prayers.length} />
                </span>
                <span>Total Prayers</span>
              </div>
              <span aria-hidden="true" className="hidden sm:block h-5 w-px bg-primary/20" />
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl text-on-surface leading-none">
                  <TextRollNumber value={bookmarkedIds.length} />
                </span>
                <span>Bookmarked</span>
              </div>
              {driveCount > 0 && (
                <>
                  <span aria-hidden="true" className="hidden sm:block h-5 w-px bg-primary/20" />
                  <div className="flex items-center gap-2">
                    <span className="font-display text-2xl text-on-surface leading-none">
                      <TextRollNumber value={driveCount} />
                    </span>
                    <span>Drive Docs</span>
                  </div>
                </>
              )}
            </div>
          </header>

          {/* Controls Toolbar: Filter Tabs + Expanding Search + Hold-to-Confirm Clear Bookmarks */}
          <section
            aria-label="Filter and search prayers"
            className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-primary/20 pb-5"
          >
            {/* Filter Pills */}
            <div
              role="tablist"
              aria-label="Filter prayers by type"
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0"
            >
              {(
                [
                  { id: "all", label: "All", count: prayers.length },
                  {
                    id: "reading",
                    label: "Reading",
                    count: prayers.length - driveCount,
                  },
                  { id: "drive", label: "Drive", count: driveCount },
                  {
                    id: "bookmarked",
                    label: "Bookmarked",
                    count: bookmarkedIds.length,
                  },
                ] as const
              ).map((tab) => {
                const active = filterMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilterMode(tab.id)}
                    className={`cms-btn-press relative shrink-0 rounded-full px-4 py-1.5 font-label text-[11px] uppercase cursor-pointer transition-colors ${
                      active
                        ? "text-on-primary"
                        : "border border-primary/20 bg-soft-white/70 text-on-surface-muted hover:text-on-surface hover:bg-warm-sand/60"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="prayers-filter-pill"
                        transition={{
                          type: "spring",
                          stiffness: 460,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5 tabular-nums">
                      <span>{tab.label}</span>
                      <span className="opacity-75">({tab.count})</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search Expand + Hold-to-Confirm Clear Bookmarks */}
            <div className="flex flex-wrap items-center gap-2.5">
              <motion.div
                layout={!prefersReducedMotion}
                transition={{ duration: 0.26, ease: MOTION_EASINGS.reveal }}
                className={`relative flex items-center rounded-full border transition-colors ${
                  searchOpen || searchQuery
                    ? "w-full sm:w-[270px] border-primary/45 bg-soft-white shadow-xs"
                    : "w-[128px] border-primary/25 bg-soft-white/75 hover:border-primary/45"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(true);
                    window.requestAnimationFrame(() =>
                      searchInputRef.current?.focus()
                    );
                  }}
                  aria-label="Search prayers"
                  className="pl-3.5 pr-2 py-2 text-on-surface-muted cursor-pointer shrink-0"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </button>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => {
                    if (!searchQuery) setSearchOpen(false);
                  }}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search…"
                  aria-label="Search prayers by title or text"
                  className="w-full bg-transparent pr-3 py-2 font-body text-xs text-on-surface placeholder:text-on-surface-muted/70 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="pr-3 text-xs text-on-surface-muted hover:text-on-surface cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </motion.div>

              {bookmarkedIds.length > 0 && (
                <HoldConfirmButton
                  label="Clear Saved"
                  holdingLabel="Clearing"
                  pendingLabel="Cleared"
                  ariaLabel="Hold to clear all bookmarked prayers"
                  onConfirm={handleClearBookmarks}
                  className="!rounded-full !border-primary/40 !bg-warm-sand/90 hover:!bg-primary !text-on-surface hover:!text-on-primary"
                />
              )}
            </div>
          </section>

          {/* Live Typing Search Input Feedback */}
          <AnimatePresence>
            {searchQuery.trim().length > 0 && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="mt-3 font-meta text-xs text-on-surface-muted tabular-nums"
              >
                Found{" "}
                <strong className="text-on-surface font-semibold">
                  {filteredPrayers.length}
                </strong>{" "}
                {filteredPrayers.length === 1 ? "prayer" : "prayers"} matching “
                {searchQuery.trim()}”
              </motion.p>
            )}
          </AnimatePresence>

          {/* Prayers List or Animated Empty State */}
          <div ref={listContainerRef} className="mt-10 space-y-10">
            <AnimatePresence mode="popLayout">
              {filteredPrayers.length === 0 ? (
                <motion.div
                  key="empty-state"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 12, scale: 0.98 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.98 }
                  }
                  transition={{ duration: 0.34, ease: MOTION_EASINGS.reveal }}
                  className="relative rounded-deck border border-primary/20 bg-soft-white/75 px-6 sm:px-10 py-16 text-center overflow-hidden"
                >
                  <svg
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full"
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
                      strokeOpacity="0.22"
                      strokeDasharray="6 6"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.9, ease: MOTION_EASINGS.reveal }}
                    />
                  </svg>

                  <div className="relative z-10 flex flex-col items-center">
                    <span className="w-14 h-14 rounded-full bg-warm-sand border border-primary/20 flex items-center justify-center text-primary">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 7v14" />
                        <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
                      </svg>
                    </span>
                    <h2 className="mt-5 font-display text-2xl sm:text-3xl text-on-surface">
                      {prayers.length === 0
                        ? "No prayers published yet."
                        : filterMode === "bookmarked"
                          ? "No bookmarked prayers yet."
                          : "No prayers match your search."}
                    </h2>
                    <p className="mt-2 font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                      {prayers.length === 0
                        ? "Prayers added by the Intercession Team or Council will appear here as soon as they are published."
                        : filterMode === "bookmarked"
                          ? "Tap the bookmark icon on any prayer to save it here — and the side menu will automatically focus on your saved list."
                          : "Try clearing your search terms or switching back to all prayers."}
                    </p>
                    {hasFiltersActive && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilterMode("all");
                          setSearchQuery("");
                        }}
                        className="cms-btn-press mt-6 rounded-full bg-primary text-on-primary px-6 py-2.5 font-label text-label-xs uppercase hover:bg-on-secondary cursor-pointer"
                      >
                        Show all prayers
                      </button>
                    )}
                  </div>
                </motion.div>
              ) : (
                filteredPrayers.map((prayer, idx) => (
                  <PrayerCard
                    key={prayer.id}
                    prayer={prayer}
                    index={idx}
                    totalCount={filteredPrayers.length}
                    isActive={prayer.id === activePrayerId}
                    isBookmarked={bookmarkedIds.includes(prayer.id)}
                    echoPulseKey={echoById[prayer.id] ?? 0}
                    onToggleBookmark={handleToggleBookmark}
                    onOpenDrivePreview={(url, title) =>
                      setPreviewDoc({ url, title })
                    }
                    onNotify={showToast}
                  />
                ))
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Small Bottom Nav in Prayers Page */}
        <nav
          aria-label="Prayers page navigation"
          className="mt-12 pt-7 border-t border-primary/20 flex flex-wrap items-center justify-between gap-4"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-soft-white px-4 py-2 font-label text-label-xs uppercase text-on-surface hover:bg-warm-sand transition-colors"
          >
            ← Home
          </Link>
          <Link
            href="/materials"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 font-label text-label-xs uppercase text-on-primary hover:bg-on-secondary transition-colors"
          >
            Explore Materials →
          </Link>
        </nav>

        {/* Inline Google Drive Preview Modal */}
        <DrivePreviewModal
          title={previewDoc?.title ?? ""}
          gdriveUrl={previewDoc?.url ?? null}
          onClose={() => setPreviewDoc(null)}
        />

        {/* Subtle bottom-right Toast */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 16, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 10, scale: 0.96 }
              }
              transition={{ duration: 0.2, ease: MOTION_EASINGS.reveal }}
              className="fixed bottom-16 lg:bottom-6 right-5 z-[65] rounded-2xl cms-liquid-glass border-primary/25 px-4 py-3 text-sm text-on-surface shadow-xl flex items-center gap-2.5"
            >
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-emerald-600 shrink-0"
              />
              <span>{toastMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </CmsContentCrossfade>
  );
}
