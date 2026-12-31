"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RosaryThreeBackground } from "@/components/prayer/RosaryThreeBackground";
import {
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_SPRINGS,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

const ODOMETER_DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const COMPLETE_RESET_DELAY_MS = 2000;

const TICK_PARTICLES = [
  { angle: 0, dist: 54, size: 7, color: "#10B981", delay: 0 },
  { angle: 28, dist: 42, size: 5, color: "#34D399", delay: 0.02 },
  { angle: 56, dist: 60, size: 6, color: "#059669", delay: 0.01 },
  { angle: 88, dist: 46, size: 5, color: "#D9CBBF", delay: 0.03 },
  { angle: 118, dist: 58, size: 7, color: "#10B981", delay: 0.015 },
  { angle: 148, dist: 44, size: 5, color: "#6EE7B7", delay: 0.025 },
  { angle: 178, dist: 56, size: 6, color: "#059669", delay: 0.01 },
  { angle: 208, dist: 44, size: 5, color: "#6F4E37", delay: 0.03 },
  { angle: 238, dist: 60, size: 7, color: "#10B981", delay: 0.02 },
  { angle: 268, dist: 48, size: 5, color: "#34D399", delay: 0.01 },
  { angle: 298, dist: 58, size: 6, color: "#059669", delay: 0.025 },
  { angle: 330, dist: 46, size: 5, color: "#D9CBBF", delay: 0.015 },
] as const;

const MYSTERY_BY_WEEKDAY: Record<string, string> = {
  Monday: "Joyful Mystery",
  Tuesday: "Sorrowful Mystery",
  Wednesday: "Glorious Mystery",
  Thursday: "Luminous Mystery",
  Friday: "Sorrowful Mystery",
  Saturday: "Joyful Mystery",
  Sunday: "Glorious Mystery",
};

function getTodayMysteryLabel(): string {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
  }).format(new Date());
  const mystery = MYSTERY_BY_WEEKDAY[weekday] ?? "Joyful Mystery";
  return `${weekday} · ${mystery}`;
}

export function HailMaryCounter({
  initialWeeklyTotal = 0,
  initialMonthlyTotal = 0,
  initialGlobalTotal = 0,
}: {
  initialWeeklyTotal?: number;
  initialMonthlyTotal?: number;
  initialGlobalTotal?: number;
}) {
  const [weeklyTotal, setWeeklyTotal] = useState(initialWeeklyTotal);
  const [monthlyTotal, setMonthlyTotal] = useState(initialMonthlyTotal);
  const [globalTotal, setGlobalTotal] = useState(initialGlobalTotal);
  const [globalPulse, setGlobalPulse] = useState(false);
  const [fullPrayerExpanded, setFullPrayerExpanded] = useState(false);
  const [mysteryLabel, setMysteryLabel] = useState<string>("");
  const [haloPulseKey, setHaloPulseKey] = useState(0);
  const [rosaryPulseKey, setRosaryPulseKey] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [inView, setInView] = useState(true);
  const { prefersReducedMotion } = useMotionPrefs();

  const cardContainerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const completeTimerRef = useRef<number | null>(null);
  const globalPulseTimerRef = useRef<number | null>(null);
  const completionPendingRef = useRef(false);
  const dragGrabOffsetRef = useRef<number>(0);
  const [sliderRatio, setSliderRatio] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [trackWidth, setTrackWidth] = useState(458);
  const knobSize = 54;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setMysteryLabel(getTodayMysteryLabel());
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
      if (globalPulseTimerRef.current !== null) {
        window.clearTimeout(globalPulseTimerRef.current);
      }
    };
  }, []);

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
    const el = trackRef.current;
    if (!el) return;
    const updateTrackMetrics = () => {
      if (!isComplete && el.clientWidth > 100) {
        setTrackWidth(el.clientWidth);
      }
    };
    updateTrackMetrics();
    const ro = new ResizeObserver(updateTrackMetrics);
    ro.observe(el);
    window.addEventListener("resize", updateTrackMetrics);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateTrackMetrics);
    };
  }, [isComplete]);

  // 5 decades = 50 Hail Marys per rosary; driven directly by DB weekly count
  // and resets cleanly to Decade 1 after every 50th Hail Mary.
  const rosaryProgress =
    weeklyTotal === 0 ? 0 : ((weeklyTotal - 1) % 50) + 1;
  const decadeIndex =
    rosaryProgress === 0 ? 1 : Math.floor((rosaryProgress - 1) / 10) + 1;
  const beadCount =
    rosaryProgress === 0 ? 0 : ((rosaryProgress - 1) % 10) + 1;

  const incrementHailMary = () => {
    if (completionPendingRef.current) return;
    completionPendingRef.current = true;

    const nextWeekly = weeklyTotal + 1;
    setWeeklyTotal(nextWeekly);
    if (nextWeekly > 0 && nextWeekly % 10 === 0) {
      setHaloPulseKey((k) => k + 1);
    }

    setIsDragging(false);
    setSliderRatio(1);
    setIsComplete(true);
    setBurstKey((k) => k + 1);
    setRosaryPulseKey((k) => k + 1);

    // Fire-and-forget DB increment (no acknowledgement or server overwrite).
    // Other people's increments appear only on the next page refresh.
    void fetch("/api/prayer-corner/rosary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta: 1 }),
      keepalive: true,
    }).catch(() => {});

    if (completeTimerRef.current !== null) {
      window.clearTimeout(completeTimerRef.current);
    }

    completeTimerRef.current = window.setTimeout(() => {
      completeTimerRef.current = null;
      completionPendingRef.current = false;
      setIsComplete(false);
      setSliderRatio(0);

      // Optimistically bump monthly and total community counters after tick returns
      setMonthlyTotal((prev) => prev + 1);
      setGlobalTotal((prev) => prev + 1);

      setGlobalPulse(true);
      if (globalPulseTimerRef.current !== null) {
        window.clearTimeout(globalPulseTimerRef.current);
      }
      globalPulseTimerRef.current = window.setTimeout(() => {
        globalPulseTimerRef.current = null;
        setGlobalPulse(false);
      }, 900);
    }, COMPLETE_RESET_DELAY_MS);
  };

  const computeRatioFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const innerWidth = Math.max(knobSize, track.clientWidth);
    const usable = Math.max(1, innerWidth - knobSize);
    const trackInnerLeft = rect.left + track.clientLeft;
    const raw = (clientX - trackInnerLeft - dragGrabOffsetRef.current) / usable;
    return Math.max(0, Math.min(1, raw));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isComplete || completionPendingRef.current) return;
    e.preventDefault();
    const track = trackRef.current;
    if (track && track.clientWidth > 100) {
      setTrackWidth(track.clientWidth);
    }
    const knobRect = e.currentTarget.getBoundingClientRect();
    dragGrabOffsetRef.current = e.clientX - knobRect.left;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || isComplete || completionPendingRef.current) return;
    const ratio = computeRatioFromClientX(e.clientX);
    setSliderRatio(ratio);
    // Complete smoothly as soon as the user drags all the way to the end
    if (ratio >= 0.98) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      incrementHailMary();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || isComplete || completionPendingRef.current) return;
    setIsDragging(false);
    const ratio = computeRatioFromClientX(e.clientX);
    if (ratio >= 0.92) {
      incrementHailMary();
      return;
    }
    setSliderRatio(0);
  };

  const handlePointerCancel = () => {
    if (isComplete || completionPendingRef.current) return;
    setIsDragging(false);
    setSliderRatio(0);
  };

  const maxTravel = Math.max(0, trackWidth - knobSize);
  const knobX = sliderRatio * maxTravel;
  const digits = String(weeklyTotal).split("");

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
        {/* Hanging 53-bead rosary framing the card with liquid fill & 3D tilt */}
        <RosaryThreeBackground
          pulseKey={rosaryPulseKey}
          todayCount={weeklyTotal}
        />

        <svg
          key={haloPulseKey}
          className={`pointer-events-none absolute inset-0 z-[2] w-full h-full ${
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
          <span className="font-label text-label-sm uppercase font-semibold prayer-warm-text">
            HAIL MARY
          </span>
          <span className="font-meta text-meta-sm font-medium prayer-warm-muted min-h-[1.25em]">
            {mysteryLabel}
          </span>
        </div>

        {/* Center count + Decade beads + Pray-along */}
        <div className="relative z-10 flex flex-col items-center text-center my-gutter-lg">
          <div
            className="odometer-mask py-3 px-4 inline-flex items-center justify-center"
            aria-live="polite"
            aria-label={`${weeklyTotal} Hail Marys prayed this week`}
          >
            <motion.div
              animate={
                isComplete && !prefersReducedMotion
                  ? { scale: [1, 1.045, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: 0.42, ease: MOTION_EASINGS.reveal }}
              className="sculpted-count tabular-nums select-none inline-flex items-center justify-center"
            >
              {digits.map((digitChar, i) => {
                const digit = Number(digitChar);
                return (
                  <span
                    key={`drum-${digits.length - i}`}
                    className="relative inline-block h-[1.12em] w-[0.70em] overflow-hidden align-top"
                  >
                    <span
                      className={`flex flex-col items-center will-change-transform ${
                        prefersReducedMotion
                          ? ""
                          : "transition-transform duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                      }`}
                      style={{ transform: `translateY(-${digit * 10}%)` }}
                    >
                      {ODOMETER_DIGITS.map((n) => (
                        <span
                          key={n}
                          className="h-[1.12em] leading-[1.12em] flex items-center justify-center"
                        >
                          {n}
                        </span>
                      ))}
                    </span>
                  </span>
                );
              })}
            </motion.div>
          </div>
          <span className="mt-1 font-label text-label-sm uppercase font-semibold tracking-[0.16em] prayer-warm-text">
            PRAYED THIS WEEK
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
            <span className="font-meta text-meta-sm font-medium prayer-warm-muted tabular-nums">
              Decade {decadeIndex} · {beadCount} of 10
            </span>
          </div>

          <div className="mt-gutter-lg max-w-[420px] flex flex-col items-center">
            <motion.div
              layout={!prefersReducedMotion}
              transition={{
                duration: prefersReducedMotion
                  ? MOTION_DURATIONS.reduced
                  : 0.42,
                ease: MOTION_EASINGS.reveal,
              }}
              className="relative font-display italic text-body-lg prayer-warm-text text-pretty"
            >
              <p>
                “Hail Mary, full of grace, the Lord is with thee
                <AnimatePresence mode="popLayout" initial={false}>
                  {fullPrayerExpanded ? (
                    <motion.span
                      key="period"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : 0.18,
                      }}
                    >
                      .
                    </motion.span>
                  ) : (
                    <motion.span
                      key="ellipsis"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : 0.18,
                      }}
                    >
                      …”
                    </motion.span>
                  )}
                </AnimatePresence>
              </p>

              <AnimatePresence initial={false}>
                {fullPrayerExpanded && (
                  <motion.div
                    key="full-prayer-body"
                    id="hail-mary-full-prayer"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0, height: 0 }
                        : { opacity: 0, height: 0, y: -6 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1, height: "auto" }
                        : { opacity: 1, height: "auto", y: 0 }
                    }
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0, height: 0 }
                        : { opacity: 0, height: 0, y: -4 }
                    }
                    transition={{
                      height: {
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : 0.45,
                        ease: MOTION_EASINGS.reveal,
                      },
                      opacity: {
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : 0.34,
                        ease: MOTION_EASINGS.reveal,
                      },
                      y: {
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : 0.4,
                        ease: MOTION_EASINGS.reveal,
                      },
                    }}
                    className="overflow-hidden"
                  >
                    <motion.p
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 8 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion ? undefined : { opacity: 0, y: -4 }
                      }
                      transition={{
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : 0.4,
                        delay: prefersReducedMotion ? 0 : 0.08,
                        ease: MOTION_EASINGS.reveal,
                      }}
                      className="mt-1.5"
                    >
                      Blessed art thou among women, and blessed is the fruit of
                      thy womb, Jesus.
                    </motion.p>
                    <motion.p
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 8 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion ? undefined : { opacity: 0, y: -4 }
                      }
                      transition={{
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : 0.4,
                        delay: prefersReducedMotion ? 0 : 0.16,
                        ease: MOTION_EASINGS.reveal,
                      }}
                      className="mt-1.5"
                    >
                      Holy Mary, Mother of God, pray for us sinners, now and at
                      the hour of our death.{" "}
                      <span className="not-italic font-normal text-primary">
                        Amen.”
                      </span>
                    </motion.p>
                    <motion.span
                      aria-hidden="true"
                      initial={{ scaleX: 0, opacity: 0 }}
                      animate={{ scaleX: 1, opacity: 1 }}
                      exit={{ scaleX: 0, opacity: 0 }}
                      transition={{
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : 0.48,
                        delay: prefersReducedMotion ? 0 : 0.14,
                        ease: MOTION_EASINGS.reveal,
                      }}
                      className="mx-auto mt-3 block h-px w-20 origin-center bg-gradient-to-r from-transparent via-primary/45 to-transparent"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            <button
              type="button"
              onClick={() => setFullPrayerExpanded((prev) => !prev)}
              aria-expanded={fullPrayerExpanded}
              aria-controls="hail-mary-full-prayer"
              className="mt-gutter-sm group inline-flex items-center gap-1.5 font-meta text-meta-sm text-on-surface-muted border-b border-primary/35 pb-0.5 hover:text-on-surface hover:border-primary transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-xs"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={fullPrayerExpanded ? "less" : "more"}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 4 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -4 }
                  }
                  transition={{
                    duration: prefersReducedMotion
                      ? MOTION_DURATIONS.reduced
                      : 0.18,
                    ease: MOTION_EASINGS.reveal,
                  }}
                >
                  {fullPrayerExpanded ? "Show less" : "Read full prayer"}
                </motion.span>
              </AnimatePresence>
              <motion.svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                animate={{ rotate: fullPrayerExpanded ? 180 : 0 }}
                transition={{
                  duration: prefersReducedMotion
                    ? MOTION_DURATIONS.reduced
                    : 0.28,
                  ease: MOTION_EASINGS.reveal,
                }}
                className="text-on-surface-muted group-hover:text-on-surface transition-colors"
              >
                <path d="m6 9 6 6 6-6" />
              </motion.svg>
            </button>
          </div>
        </div>

        {/* Slide-to-pray control + utility row + monthly total */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="relative w-full max-w-[460px] h-14 flex items-center justify-center">
            {/* Localized emerald particle burst when slider completes */}
            <AnimatePresence>
              {isComplete && !prefersReducedMotion && (
                <div
                  key={`burst-${burstKey}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
                >
                  {/* Expanding emerald halo rings */}
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0.7 }}
                    animate={{ scale: 2.15, opacity: 0 }}
                    transition={{ duration: 0.65, ease: MOTION_EASINGS.reveal }}
                    className="absolute w-14 h-14 rounded-full border-2 border-emerald-500/70"
                  />
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0.45 }}
                    animate={{ scale: 2.6, opacity: 0 }}
                    transition={{
                      duration: 0.8,
                      delay: 0.08,
                      ease: MOTION_EASINGS.reveal,
                    }}
                    className="absolute w-14 h-14 rounded-full border border-emerald-400/60"
                  />
                  {/* Radial emerald + warm ivory sparkle particles */}
                  {TICK_PARTICLES.map((p, idx) => {
                    const rad = (p.angle * Math.PI) / 180;
                    const tx = Math.cos(rad) * p.dist;
                    const ty = Math.sin(rad) * p.dist;
                    return (
                      <motion.span
                        key={idx}
                        initial={{ x: 0, y: 0, scale: 0.35, opacity: 0 }}
                        animate={{
                          x: tx,
                          y: ty,
                          scale: [0.35, 1.15, 0.2],
                          opacity: [0, 1, 0],
                        }}
                        transition={{
                          duration: 0.72,
                          delay: p.delay,
                          ease: MOTION_EASINGS.reveal,
                        }}
                        style={{
                          width: p.size,
                          height: p.size,
                          backgroundColor: p.color,
                        }}
                        className="absolute rounded-full shadow-[0_0_8px_rgba(16,185,129,0.45)]"
                      />
                    );
                  })}
                </div>
              )}
            </AnimatePresence>

            <motion.div
              ref={trackRef}
              role="slider"
              aria-label={
                isComplete
                  ? "Hail Mary prayed"
                  : "Slide to pray a Hail Mary"
              }
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={isComplete ? 100 : Math.round(sliderRatio * 100)}
              aria-disabled={isComplete}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  incrementHailMary();
                }
              }}
              animate={{
                width: isComplete ? 56 : "100%",
                backgroundColor: isComplete
                  ? "rgb(5, 150, 105)"
                  : "rgba(229, 228, 226, 0.6)",
                borderColor: isComplete
                  ? "rgba(4, 120, 87, 0.9)"
                  : "rgba(111, 78, 55, 0.3)",
                boxShadow: isComplete
                  ? "0 10px 28px rgba(5, 150, 105, 0.35), 0 0 0 8px rgba(16, 185, 129, 0.16)"
                  : "0 0 0 0px rgba(16, 185, 129, 0)",
                scale: isComplete && !prefersReducedMotion ? [0.96, 1.06, 1] : 1,
              }}
              transition={
                prefersReducedMotion
                  ? { duration: MOTION_DURATIONS.reduced }
                  : {
                      width: { type: "spring", stiffness: 360, damping: 28 },
                      backgroundColor: { duration: 0.25 },
                      borderColor: { duration: 0.25 },
                      boxShadow: { duration: 0.35 },
                      scale: { duration: 0.4, ease: MOTION_EASINGS.reveal },
                    }
              }
              className="relative h-14 rounded-full border flex items-center justify-center overflow-hidden select-none"
            >
              {/* Slide trail */}
              <div
                className={`absolute inset-0 slide-trail rounded-full pointer-events-none origin-left ${
                  isDragging
                    ? ""
                    : "transition-[transform,opacity] duration-300 ease-out"
                }`}
                style={{
                  transform: `scaleX(${Math.max(0.12, sliderRatio)})`,
                  opacity: isComplete ? 0 : 1,
                }}
              />

              {/* Prompt text */}
              <span
                className="relative z-10 w-full text-center font-body text-[14px] text-on-surface pointer-events-none whitespace-nowrap transition-opacity duration-150"
                style={{
                  opacity: isComplete ? 0 : Math.max(0, 1 - sliderRatio * 1.4),
                }}
              >
                Slide to pray a Hail Mary
              </span>

              {/* Draggable knob */}
              <motion.div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                aria-hidden={isComplete}
                className={`absolute z-20 left-0 top-0 w-[54px] h-[54px] rounded-full bg-primary text-on-primary flex items-center justify-center knob-glow touch-none ${
                  isComplete
                    ? "pointer-events-none"
                    : "cursor-grab active:cursor-grabbing"
                }`}
                animate={{
                  x: knobX,
                  opacity: isComplete ? 0 : 1,
                  scale: isComplete ? 0.4 : 1,
                }}
                transition={
                  isDragging
                    ? { duration: 0 }
                    : prefersReducedMotion
                      ? { duration: MOTION_DURATIONS.reduced }
                      : {
                          x: MOTION_SPRINGS.knob,
                          opacity: { duration: 0.16 },
                          scale: { duration: 0.2 },
                        }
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

              {/* Animated green tick */}
              <AnimatePresence>
                {isComplete && (
                  <motion.div
                    key="green-tick"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.4, rotate: -14 }
                    }
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.5 }
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: MOTION_DURATIONS.reduced }
                        : {
                            type: "spring",
                            stiffness: 420,
                            damping: 22,
                            delay: 0.08,
                          }
                    }
                    className="absolute inset-0 z-30 flex items-center justify-center text-white pointer-events-none"
                  >
                    <svg
                      width="26"
                      height="26"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M5 13l4 4L19 7"
                        initial={{ pathLength: prefersReducedMotion ? 1 : 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.34,
                          delay: prefersReducedMotion ? 0 : 0.14,
                          ease: MOTION_EASINGS.reveal,
                        }}
                      />
                    </svg>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          <div className="w-full max-w-[460px] mt-gutter-md flex items-center justify-center">
            <div className="min-h-[32px] inline-flex items-center gap-gutter-xs font-meta text-meta-sm">
              <AnimatePresence>
                {isComplete && (
                  <motion.span
                    key="prayed-msg"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 4 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -4 }
                    }
                    transition={{
                      duration: prefersReducedMotion
                        ? MOTION_DURATIONS.reduced
                        : 0.22,
                      ease: MOTION_EASINGS.reveal,
                    }}
                    className="inline-flex items-center gap-gutter-xs text-emerald-700 font-medium"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Prayed 1 Hail Mary</span>
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div
            aria-live="polite"
            className={`mt-gutter-lg w-full max-w-[460px] flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-meta text-meta-sm text-center tabular-nums transition-colors duration-300 ${
              globalPulse ? "text-emerald-700 font-medium" : "prayer-warm-muted"
            }`}
          >
            <span>
              Week:{" "}
              <motion.span
                key={`w-${weeklyTotal}`}
                initial={
                  prefersReducedMotion || weeklyTotal === initialWeeklyTotal
                    ? false
                    : { y: 6, opacity: 0 }
                }
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  duration: prefersReducedMotion
                    ? MOTION_DURATIONS.reduced
                    : 0.32,
                  ease: MOTION_EASINGS.reveal,
                }}
                className="inline-block font-medium"
              >
                {weeklyTotal.toLocaleString("en-US")}
              </motion.span>
            </span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span>
              This Month:{" "}
              <motion.span
                key={`m-${monthlyTotal}`}
                initial={
                  prefersReducedMotion || monthlyTotal === initialMonthlyTotal
                    ? false
                    : { y: 6, opacity: 0 }
                }
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  duration: prefersReducedMotion
                    ? MOTION_DURATIONS.reduced
                    : 0.32,
                  ease: MOTION_EASINGS.reveal,
                }}
                className="inline-block font-medium"
              >
                {monthlyTotal.toLocaleString("en-US")}
              </motion.span>
            </span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span>
              Total:{" "}
              <motion.span
                key={`g-${globalTotal}`}
                initial={
                  prefersReducedMotion || globalTotal === initialGlobalTotal
                    ? false
                    : { y: 6, opacity: 0 }
                }
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  duration: prefersReducedMotion
                    ? MOTION_DURATIONS.reduced
                    : 0.32,
                  ease: MOTION_EASINGS.reveal,
                }}
                className="inline-block font-medium"
              >
                {globalTotal.toLocaleString("en-US")}
              </motion.span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
