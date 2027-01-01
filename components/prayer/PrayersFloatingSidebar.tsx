"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { PrayerRecord } from "@/lib/cms/types";
import { MOTION_EASINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface PrayersFloatingSidebarProps {
  allPrayers: PrayerRecord[];
  bookmarkedPrayers: PrayerRecord[];
  activePrayerId: string | null;
  scrollProgress: number;
  onSelectPrayer: (prayer: PrayerRecord) => void;
}

export function PrayersFloatingSidebar({
  allPrayers,
  bookmarkedPrayers,
  activePrayerId,
  scrollProgress,
  onSelectPrayer,
}: PrayersFloatingSidebarProps) {
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();
  const [expanded, setExpanded] = useState(false);
  const [peekAll, setPeekAll] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Magnetic pull on collapse/expand button
  const [magOffset, setMagOffset] = useState({ x: 0, y: 0 });
  const listRef = useRef<HTMLUListElement>(null);

  // Signature rule from spec: when user has bookmarked prayers, the sidebar
  // displays ONLY bookmarked prayers (unless they temporarily tap "All").
  const hasBookmarks = bookmarkedPrayers.length > 0;
  const showingBookmarkedOnly = hasBookmarks && !peekAll;
  const sidebarItems = showingBookmarkedOnly ? bookmarkedPrayers : allPrayers;

  const activeIdx = Math.max(
    0,
    sidebarItems.findIndex((p) => p.id === activePrayerId)
  );
  const activeDisplayNum = String(
    sidebarItems[activeIdx]?.display_order ?? activeIdx + 1
  ).padStart(2, "0");

  // Auto-scroll the sidebar's own internal list when scroll-spy advances
  useEffect(() => {
    const list = listRef.current;
    if (!list || !activePrayerId || !expanded) return;
    const item = list.querySelector<HTMLElement>(
      `[data-sidebar-prayer-id="${activePrayerId}"]`
    );
    if (item) {
      item.scrollIntoView({
        block: "nearest",
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    }
  }, [activePrayerId, expanded, prefersReducedMotion]);

  if (allPrayers.length === 0) return null;

  const handleMagMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion || isTouchDevice) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setMagOffset({
      x: ((e.clientX - rect.left) / rect.width - 0.5) * 8,
      y: ((e.clientY - rect.top) / rect.height - 0.5) * 6,
    });
  };

  return (
    <>
      {/* ================================================================
          DESKTOP: Custom Vertically-Centered "Cut" Floating Sidebar Rail
          (NOT a full-height edge sidebar — floats smoothly mid-screen!)
          ================================================================ */}
      <aside
        aria-label={
          showingBookmarkedOnly ? "Bookmarked Prayers" : "Prayers Index"
        }
        onMouseEnter={() => {
          if (!isTouchDevice) setExpanded(true);
        }}
        onMouseLeave={() => {
          if (!isTouchDevice) {
            setExpanded(false);
            setHoveredId(null);
          }
        }}
        className="hidden lg:flex fixed left-4 xl:left-7 top-1/2 -translate-y-1/2 z-30 flex-col items-start pointer-events-auto"
      >
        <motion.div
          layout={!prefersReducedMotion}
          transition={{ duration: 0.32, ease: MOTION_EASINGS.reveal }}
          className={`prayer-cut-sidebar relative max-h-[66vh] rounded-[26px] flex flex-col overflow-visible transition-[width,padding] duration-300 ${
            expanded ? "w-[248px] p-3.5" : "w-[44px] py-4 px-2 items-center"
          }`}
        >
          {/* Decorative cut-out notches on top & bottom */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 w-7 h-1.5 rounded-full bg-primary/20"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-7 h-1.5 rounded-full bg-primary/20"
          />

          {/* Header (Collapsed: Text Roll active index; Expanded: mode + toggle) */}
          <div
            className={`w-full flex items-center shrink-0 ${
              expanded
                ? "justify-between gap-2 pb-2.5 mb-2 border-b border-primary/15"
                : "justify-center pb-3 mb-2 border-b border-primary/15"
            }`}
          >
            {expanded ? (
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 font-label text-[10px] uppercase tracking-wider text-on-surface font-semibold truncate">
                  {showingBookmarkedOnly ? (
                    <>
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        aria-hidden="true"
                        className="text-primary shrink-0"
                      >
                        <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
                      </svg>
                      <span>Saved ({bookmarkedPrayers.length})</span>
                    </>
                  ) : (
                    <span>Prayers ({allPrayers.length})</span>
                  )}
                </span>

                {hasBookmarks && (
                  <button
                    type="button"
                    onClick={() => setPeekAll((prev) => !prev)}
                    className="cms-btn-press rounded-full border border-primary/25 bg-soft-white/75 px-2 py-0.5 font-label text-[9px] uppercase text-on-surface-muted hover:text-on-surface cursor-pointer shrink-0"
                  >
                    {peekAll ? "Saved" : "All"}
                  </button>
                )}
              </div>
            ) : (
              /* Collapsed Text Roll Active Number */
              <div className="relative h-5 overflow-hidden font-label text-[11px] font-semibold text-primary tabular-nums">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={activeDisplayNum}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { y: 12, opacity: 0 }
                    }
                    animate={{ y: 0, opacity: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { y: -12, opacity: 0 }
                    }
                    transition={{ duration: 0.22, ease: MOTION_EASINGS.reveal }}
                    className="block leading-5"
                  >
                    {activeDisplayNum}
                  </motion.span>
                </AnimatePresence>
              </div>
            )}

            {expanded && (
              <motion.button
                type="button"
                onMouseMove={handleMagMove}
                onMouseLeave={() => setMagOffset({ x: 0, y: 0 })}
                animate={{ x: magOffset.x, y: magOffset.y }}
                transition={{ type: "spring", stiffness: 320, damping: 20 }}
                onClick={() => setExpanded(false)}
                aria-label="Collapse prayers sidebar"
                className="cms-btn-press w-6 h-6 rounded-full border border-primary/20 bg-soft-white/75 flex items-center justify-center text-xs text-on-surface-muted hover:text-on-surface cursor-pointer shrink-0"
              >
                ‹
              </motion.button>
            )}
          </div>

          {/* Bookmark indicator dot when collapsed & in Bookmarked mode */}
          {!expanded && showingBookmarkedOnly && (
            <span
              title="Showing bookmarked prayers only"
              className="mb-2 inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary/15 text-primary"
              aria-hidden="true"
            >
              <svg
                width="9"
                height="9"
                viewBox="0 0 24 24"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
              </svg>
            </span>
          )}

          {/* Items list with connected Liquid Fill progress rail */}
          <div className="relative w-full overflow-y-auto no-scrollbar pr-0.5">
            {expanded && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[10px] top-2 bottom-2 w-[2px] rounded-full bg-primary/15 overflow-hidden"
              >
                <div
                  className="prayer-liquid-bar w-full origin-top rounded-full transition-transform duration-200 ease-out"
                  style={{
                    height: "100%",
                    transform: `scaleY(${Math.max(0.06, Math.min(1, scrollProgress))})`,
                  }}
                />
              </div>
            )}

            <ul
              ref={listRef}
              className={`flex flex-col ${
                expanded ? "gap-1 pl-0.5" : "gap-2.5 items-center"
              }`}
            >
              <AnimatePresence initial={false} mode="popLayout">
                {sidebarItems.map((prayer, idx) => {
                  const isItemActive = prayer.id === activePrayerId;
                  const isBookmarked = bookmarkedPrayers.some(
                    (b) => b.id === prayer.id
                  );
                  const num = String(prayer.display_order || idx + 1).padStart(
                    2,
                    "0"
                  );

                  if (!expanded) {
                    // NOTION-STYLE COLLAPSED BROWN INDICATOR BARS
                    return (
                      <motion.li
                        key={prayer.id}
                        layout={!prefersReducedMotion}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="relative flex items-center justify-center"
                        onMouseEnter={() => setHoveredId(prayer.id)}
                        onMouseLeave={() => setHoveredId(null)}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectPrayer(prayer)}
                          aria-label={`Jump to ${prayer.prayer_name}`}
                          className="py-1 px-1 flex items-center justify-center cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-full"
                        >
                          <motion.span
                            animate={{
                              width: isItemActive ? 24 : isBookmarked ? 16 : 11,
                              height: isItemActive ? 4 : isBookmarked ? 3 : 2,
                              backgroundColor: isItemActive
                                ? "#6F4E37"
                                : isBookmarked
                                  ? "#9A6B46"
                                  : "rgba(111, 78, 55, 0.28)",
                            }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.24,
                              ease: MOTION_EASINGS.reveal,
                            }}
                            className="block rounded-full"
                          />
                        </button>

                        {/* Hover Tooltip */}
                        <AnimatePresence>
                          {hoveredId === prayer.id && (
                            <motion.div
                              initial={{ opacity: 0, x: -4, scale: 0.96 }}
                              animate={{ opacity: 1, x: 0, scale: 1 }}
                              exit={{ opacity: 0, x: -3, scale: 0.96 }}
                              transition={{ duration: 0.14 }}
                              className="pointer-events-none absolute left-full ml-3.5 px-3 py-1.5 rounded-xl bg-[#3E2A1C] text-warm-off-white shadow-xl whitespace-nowrap z-50 flex items-center gap-2"
                            >
                              <span className="font-label text-[10px] opacity-70 tabular-nums">
                                {num}
                              </span>
                              <span className="font-body text-xs">
                                {prayer.prayer_name}
                              </span>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.li>
                    );
                  }

                  // EXPANDED SIDEBAR ROW
                  return (
                    <motion.li
                      key={prayer.id}
                      data-sidebar-prayer-id={prayer.id}
                      layout={!prefersReducedMotion}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -6 }}
                      transition={{ duration: 0.2, ease: MOTION_EASINGS.reveal }}
                    >
                      <button
                        type="button"
                        data-active={isItemActive ? "true" : "false"}
                        onClick={() => onSelectPrayer(prayer)}
                        className="prayer-fill-sweep group w-full text-left rounded-xl pl-6 pr-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <div className="relative z-10 flex items-center gap-2 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[18px] w-2.5 h-2.5 rounded-full border transition-all ${
                              isItemActive
                                ? "bg-primary border-primary scale-110 shadow-[0_0_0_3px_rgba(111,78,55,0.16)]"
                                : isBookmarked
                                  ? "bg-[#9A6B46] border-[#9A6B46]"
                                  : "bg-warm-off-white border-primary/40"
                            }`}
                          />
                          <span
                            className={`font-label text-[10px] tabular-nums shrink-0 ${
                              isItemActive
                                ? "text-primary font-semibold"
                                : "text-on-surface-muted"
                            }`}
                          >
                            {num}
                          </span>
                          <span
                            className={`font-body text-xs truncate transition-colors ${
                              isItemActive
                                ? "text-on-surface font-semibold"
                                : "text-on-surface-muted group-hover:text-on-surface"
                            }`}
                          >
                            {prayer.prayer_name}
                          </span>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`relative z-10 text-[11px] transition-all shrink-0 ${
                            isItemActive
                              ? "opacity-100 translate-x-0 text-primary"
                              : "opacity-0 -translate-x-1 group-hover:opacity-75 group-hover:translate-x-0 text-on-surface-muted"
                          }`}
                        >
                          →
                        </span>
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </div>

          {/* Subtle progress readout when expanded */}
          {expanded && (
            <div className="mt-2.5 pt-2 border-t border-primary/15 flex items-center justify-between text-[10px] font-label uppercase text-on-surface-muted tabular-nums">
              <span>{showingBookmarkedOnly ? "Saved view" : "Reading"}</span>
              <span>{Math.round(scrollProgress * 100)}%</span>
            </div>
          )}
        </motion.div>
      </aside>

      {/* ================================================================
          MOBILE / TABLET: Floating Bottom Pill + Sheet Drawer
          ================================================================ */}
      <div className="lg:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-40">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="cms-btn-press inline-flex items-center gap-2.5 rounded-full bg-[#3E2A1C] text-warm-off-white border border-white/15 px-5 py-2.5 shadow-xl font-label text-[11px] uppercase tracking-wider cursor-pointer"
        >
          <span>
            {showingBookmarkedOnly
              ? `Saved · ${bookmarkedPrayers.length}`
              : `Prayers · ${activeDisplayNum}`}
          </span>
          <span aria-hidden="true" className="opacity-70">
            ▴
          </span>
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            className="lg:hidden fixed inset-0 z-50 bg-on-secondary/40 backdrop-blur-xs flex items-end"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Prayers Navigation"
              drag="y"
              dragConstraints={{ top: 0, bottom: 180 }}
              dragElastic={0.2}
              onDragEnd={(_e, info) => {
                if (info.offset.y > 75 || info.velocity.y > 400) {
                  setMobileOpen(false);
                }
              }}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[72vh] rounded-t-[28px] bg-warm-off-white border-t border-primary/25 p-5 flex flex-col shadow-2xl"
            >
              <span
                aria-hidden="true"
                className="mx-auto mb-3 block w-10 h-1 rounded-full bg-primary/25"
              />
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-primary/15">
                <span className="font-display text-lg text-on-surface">
                  {showingBookmarkedOnly
                    ? `Bookmarked (${bookmarkedPrayers.length})`
                    : `All Prayers (${allPrayers.length})`}
                </span>
                <div className="flex items-center gap-2">
                  {hasBookmarks && (
                    <button
                      type="button"
                      onClick={() => setPeekAll((prev) => !prev)}
                      className="rounded-full border border-primary/25 px-3 py-1 font-label text-[10px] uppercase text-on-surface cursor-pointer"
                    >
                      {peekAll ? "Saved" : "All"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close prayers list"
                    className="w-8 h-8 rounded-full border border-primary/25 flex items-center justify-center text-on-surface cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              </div>

              <ul className="mt-3 overflow-y-auto divide-y divide-primary/10">
                {sidebarItems.map((prayer, idx) => {
                  const isItemActive = prayer.id === activePrayerId;
                  const num = String(prayer.display_order || idx + 1).padStart(
                    2,
                    "0"
                  );
                  return (
                    <li key={prayer.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileOpen(false);
                          onSelectPrayer(prayer);
                        }}
                        className="w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`font-label text-xs tabular-nums ${
                              isItemActive
                                ? "text-primary font-semibold"
                                : "text-on-surface-muted"
                            }`}
                          >
                            {num}
                          </span>
                          <span
                            className={`font-body text-sm truncate ${
                              isItemActive
                                ? "text-on-surface font-semibold"
                                : "text-on-surface-muted"
                            }`}
                          >
                            {prayer.prayer_name}
                          </span>
                        </div>
                        <span aria-hidden="true" className="text-on-surface-muted">
                          →
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
