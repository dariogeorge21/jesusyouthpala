"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_SPRINGS,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

const STORAGE_KEY = "jy_pala_hail_mary_today";
const HAIL_MARY_EVENT = "jy-hail-mary-change";
const DEFAULT_HAIL_MARY_COUNT = 37;

function subscribeHailMary(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(HAIL_MARY_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(HAIL_MARY_EVENT, callback);
  };
}

function getHailMarySnapshot() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = parseInt(saved, 10);
      if (!Number.isNaN(parsed) && parsed >= 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_HAIL_MARY_COUNT;
}

function setStoredHailMaryCount(next: number) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(next));
    window.dispatchEvent(new Event(HAIL_MARY_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function HailMaryCounter({
  initialMonthlyTotal = 12480,
}: {
  initialMonthlyTotal?: number;
}) {
  const todayCount = useSyncExternalStore(
    subscribeHailMary,
    getHailMarySnapshot,
    () => DEFAULT_HAIL_MARY_COUNT
  );
  const [monthlyTotal, setMonthlyTotal] = useState(initialMonthlyTotal);
  const [fullPrayerExpanded, setFullPrayerExpanded] = useState(false);
  const [haloPulseKey, setHaloPulseKey] = useState(0);
  const [completionGlow, setCompletionGlow] = useState(false);
  const [inView, setInView] = useState(true);
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();

  const cardContainerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [sliderRatio, setSliderRatio] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [trackWidth, setTrackWidth] = useState(460);
  const knobWidth = 56;

  useEffect(() => {
    const el = cardContainerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateTrackMetrics = () => {
      if (trackRef.current) {
        setTrackWidth(trackRef.current.clientWidth);
      }
    };
    updateTrackMetrics();
    window.addEventListener("resize", updateTrackMetrics);
    return () => window.removeEventListener("resize", updateTrackMetrics);
  }, []);

  const decadeIndex =
    todayCount === 0 ? 1 : Math.floor((todayCount - 1) / 10) + 1;
  const beadCount = todayCount === 0 ? 0 : ((todayCount - 1) % 10) + 1;

  const incrementHailMary = () => {
    const next = todayCount + 1;
    setStoredHailMaryCount(next);
    if (next > 0 && next % 10 === 0) {
      setHaloPulseKey((k) => k + 1);
    }
    setMonthlyTotal((prev) => prev + 1);
    setCompletionGlow(true);
    window.setTimeout(() => setCompletionGlow(false), 500);

    fetch("/api/prayer-corner/rosary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta: 1 }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.rosary_global_count) {
          setMonthlyTotal(data.rosary_global_count);
        }
      })
      .catch(() => {});
  };

  const resetToday = () => {
    setStoredHailMaryCount(0);
    setSliderRatio(0);
  };

  const computeRatioFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const usable = Math.max(1, rect.width - knobWidth - 8);
    const raw = (clientX - rect.left - knobWidth / 2) / usable;
    return Math.max(0, Math.min(1, raw));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    setSliderRatio(computeRatioFromClientX(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const ratio = computeRatioFromClientX(e.clientX);
    // Magnetic snap at the end of the track (desktop only)
    const snapped = !isTouchDevice && !prefersReducedMotion && ratio >= 0.88 ? 1 : ratio;
    setSliderRatio(snapped);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    const ratio = computeRatioFromClientX(e.clientX);
    if (ratio >= 0.85) {
      incrementHailMary();
    }
    setSliderRatio(0);
  };

  const maxTravel = Math.max(0, trackWidth - knobWidth - 8);
  const knobX = sliderRatio * maxTravel;
  const digits = String(todayCount).split("");

  return (
    <div ref={cardContainerRef} className="lg:col-span-6 relative">
      <motion.div
        className="pointer-events-none absolute -inset-10 candle-glow rounded-full"
        aria-hidden="true"
        animate={
          prefersReducedMotion || !inView
            ? { opacity: 0.7 }
            : { opacity: [0.6, 0.8, 0.6] }
        }
        transition={
          prefersReducedMotion || !inView
            ? { duration: 0 }
            : {
                duration: MOTION_DURATIONS.candleLoop,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
      />

      <div className="relative counter-glass rounded-deck w-full min-h-[580px] sm:min-h-[620px] px-6 sm:px-gutter-xl py-gutter-xl flex flex-col justify-between overflow-hidden">
        <svg
          key={haloPulseKey}
          className={`pointer-events-none absolute inset-0 w-full h-full ${
            haloPulseKey > 0 ? "halo-pulse" : ""
          }`}
          viewBox="0 0 580 620"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="290"
            cy="210"
            r="110"
            stroke="#6F4E37"
            strokeOpacity="0.08"
            strokeWidth="1"
          />
          <circle
            cx="290"
            cy="210"
            r="165"
            stroke="#6F4E37"
            strokeOpacity="0.06"
            strokeWidth="1"
          />
          <circle
            cx="290"
            cy="210"
            r="225"
            stroke="#6F4E37"
            strokeOpacity="0.045"
            strokeWidth="1"
          />
          <circle
            cx="290"
            cy="210"
            r="290"
            stroke="#6F4E37"
            strokeOpacity="0.03"
            strokeWidth="1"
          />
        </svg>

        {/* Top line */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-gutter-md">
          <span className="font-label text-label-sm uppercase text-on-surface">
            HAIL MARY
          </span>
          <span className="font-meta text-meta-sm text-on-surface-muted">
            Friday · Sorrowful Mysteries
          </span>
        </div>

        {/* Center count + Decade beads + Pray-along */}
        <div className="relative z-10 flex flex-col items-center text-center my-gutter-lg">
          <div
            className="sculpted-count tabular-nums select-none inline-flex items-center justify-center"
            aria-live="polite"
            aria-label={`${todayCount} Hail Marys prayed today`}
          >
            {digits.map((digit, i) => (
              <span
                key={`slot-${digits.length - i}`}
                className="relative inline-flex overflow-hidden leading-[0.95] px-[1px]"
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={`${digits.length - i}-${digit}`}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { y: "55%", opacity: 0 }
                    }
                    animate={{ y: "0%", opacity: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { y: "-55%", opacity: 0 }
                    }
                    transition={{
                      duration: prefersReducedMotion
                        ? MOTION_DURATIONS.reduced
                        : MOTION_DURATIONS.fast,
                      ease: MOTION_EASINGS.reveal,
                    }}
                    className="inline-block"
                  >
                    {digit}
                  </motion.span>
                </AnimatePresence>
              </span>
            ))}
          </div>
          <span className="mt-gutter-xs font-label text-label-sm uppercase text-on-surface-muted">
            PRAYED TODAY
          </span>

          <div className="mt-gutter-lg flex flex-wrap items-center justify-center gap-gutter-md">
            <div
              className="grid grid-cols-5 sm:flex items-center gap-3 sm:gap-gutter-md min-h-[44px] py-1"
              aria-label={`Rosary decade progress: ${beadCount} of 10`}
            >
              {Array.from({ length: 10 }).map((_, i) => {
                const filled = i < beadCount;
                return (
                  <motion.span
                    key={i}
                    initial={false}
                    animate={{
                      scale: filled ? 1 : 0.9,
                      boxShadow: filled
                        ? "0 0 8px rgba(111, 78, 55, 0.35)"
                        : "0 0 0 rgba(111, 78, 55, 0)",
                    }}
                    transition={{
                      duration: prefersReducedMotion
                        ? MOTION_DURATIONS.reduced
                        : MOTION_DURATIONS.beadFill,
                      ease: MOTION_EASINGS.reveal,
                    }}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      filled ? "bg-primary" : "border border-primary/60"
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-meta text-meta-sm text-on-surface-muted tabular-nums">
              Decade {decadeIndex} · {beadCount} of 10
            </span>
          </div>

          <p className="mt-gutter-lg font-display italic text-body-lg text-on-surface max-w-[420px] text-pretty">
            {fullPrayerExpanded
              ? "“Hail Mary, full of grace, the Lord is with thee. Blessed art thou among women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.”"
              : "“Hail Mary, full of grace, the Lord is with thee…”"}
          </p>
          <button
            type="button"
            onClick={() => setFullPrayerExpanded((prev) => !prev)}
            className="mt-gutter-xs font-meta text-meta-sm text-on-surface-muted border-b border-primary/35 hover:text-on-surface hover:border-primary transition-colors cursor-pointer"
          >
            {fullPrayerExpanded ? "Show less" : "Read full prayer"}
          </button>
        </div>

        {/* Slide-to-pray control + utility row + monthly total */}
        <div className="relative z-10 flex flex-col items-center">
          <div
            ref={trackRef}
            role="slider"
            aria-label="Slide to pray a Hail Mary"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(sliderRatio * 100)}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                incrementHailMary();
              }
            }}
            className="relative w-full max-w-[460px] h-14 rounded-full bg-surface-container/60 border border-primary/30 flex items-center px-1 overflow-hidden select-none"
          >
            <div
              className={`absolute inset-0 slide-trail rounded-full pointer-events-none origin-left ${
                isDragging ? "" : "transition-transform duration-300 ease-out"
              }`}
              style={{
                transform: `scaleX(${Math.max(0.12, sliderRatio)})`,
              }}
            />

            <span
              className="relative z-10 w-full text-center font-body text-[14px] text-on-surface pointer-events-none transition-opacity"
              style={{ opacity: Math.max(0, 1 - sliderRatio * 1.4) }}
            >
              Slide to pray a Hail Mary
            </span>

            <motion.div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => setIsDragging(false)}
              className="absolute z-20 left-0 top-0 w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center knob-glow cursor-grab active:cursor-grabbing touch-none"
              animate={{
                x: knobX,
                scale: completionGlow && !prefersReducedMotion ? [1, 1.12, 1] : 1,
                boxShadow: completionGlow
                  ? "0 0 24px rgba(111, 78, 55, 0.45), 0 0 0 8px rgba(237, 227, 216, 0.85)"
                  : "0 6px 18px rgba(111, 78, 55, 0.24), 0 0 0 6px rgba(237, 227, 216, 0.55)",
              }}
              transition={
                isDragging
                  ? { duration: 0 }
                  : prefersReducedMotion
                    ? { duration: MOTION_DURATIONS.reduced }
                    : MOTION_SPRINGS.knob
              }
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m6 17 5-5-5-5" />
                <path d="m13 17 5-5-5-5" />
              </svg>
            </motion.div>
          </div>

          <div className="w-full max-w-[460px] mt-gutter-md flex items-center justify-between">
            <button
              type="button"
              onClick={incrementHailMary}
              className="min-h-[44px] inline-flex items-center gap-gutter-xs font-meta text-meta-sm text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="M12 5v14" />
              </svg>
              <span>+1 Tap instead</span>
            </button>
            <button
              type="button"
              onClick={resetToday}
              className="min-h-[44px] px-2 font-meta text-meta-sm text-on-surface-muted hover:text-on-surface border-b border-transparent hover:border-primary/40 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>

          <p className="mt-gutter-lg font-meta text-meta-sm text-on-surface-muted text-center tabular-nums">
            Together this month:{" "}
            <span>{monthlyTotal.toLocaleString("en-US")}</span> Hail Marys
          </p>
        </div>
      </div>
    </div>
  );
}
