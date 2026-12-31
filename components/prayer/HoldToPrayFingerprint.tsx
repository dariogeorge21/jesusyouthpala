"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

const HAIL_MARY_FULL =
  "Hail Mary, full of grace, the Lord is with thee. Blessed art thou amongst women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.";

const HAIL_MARY_WORDS = HAIL_MARY_FULL.split(" ");
const PRAYER_DURATION_MS = 7755; // ~2% slower pace for comfortable reading
const ERROR_RESET_MS = 1150;
const COMPLETE_RESET_MS = 2500;

type PrayPhase = "idle" | "holding" | "error" | "complete";

function FingerprintIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
      <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
      <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
      <path d="M2 12a10 10 0 0 1 18-6" />
      <path d="M2 16h.01" />
      <path d="M21.8 16c.2-2 .131-5.354 0-6" />
      <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
      <path d="M8.65 22c.21-.66.45-1.32.57-2" />
      <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
    </svg>
  );
}

interface HoldToPrayFingerprintProps {
  prayed: boolean;
  label?: string;
  onComplete: (origin: ParticleOriginSnapshot | null) => void;
}

export function HoldToPrayFingerprint({
  label = "HOLD TO PRAY",
  onComplete,
}: HoldToPrayFingerprintProps) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [phase, setPhase] = useState<PrayPhase>("idle");
  const [progress, setProgress] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const errorTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const holdingRef = useRef(false);
  const completedRef = useRef(false);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const clearErrorTimer = useCallback(() => {
    if (errorTimerRef.current !== null) {
      window.clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
  }, []);

  const clearResetTimer = useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopRaf();
      clearErrorTimer();
      clearResetTimer();
    };
  }, [stopRaf, clearErrorTimer, clearResetTimer]);

  const beginHold = () => {
    if (completedRef.current || holdingRef.current) return;
    clearErrorTimer();
    clearResetTimer();
    stopRaf();
    holdingRef.current = true;
    startTimeRef.current = performance.now();
    setPhase("holding");
    setProgress(0);

    const tick = (now: number) => {
      if (!holdingRef.current) return;
      const elapsed = now - startTimeRef.current;
      const nextProgress = Math.min(1, elapsed / PRAYER_DURATION_MS);
      setProgress(nextProgress);

      if (nextProgress >= 1) {
        stopRaf();
        holdingRef.current = false;
        completedRef.current = true;
        setPhase("complete");
        onComplete(snapshotElementCenter(buttonRef.current));

        // Reset smoothly after 2.5s so the user can pray again
        resetTimerRef.current = window.setTimeout(() => {
          completedRef.current = false;
          setProgress(0);
          setPhase("idle");
          resetTimerRef.current = null;
        }, COMPLETE_RESET_MS);
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  const endHold = () => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    stopRaf();

    if (!completedRef.current) {
      setProgress(0);
      setPhase("error");
      setShakeKey((k) => k + 1);
      clearErrorTimer();
      errorTimerRef.current = window.setTimeout(() => {
        setPhase((prev) => (prev === "error" ? "idle" : prev));
        errorTimerRef.current = null;
      }, ERROR_RESET_MS);
    }
  };

  const revealedWordCount = Math.min(
    HAIL_MARY_WORDS.length,
    Math.max(1, Math.ceil(progress * HAIL_MARY_WORDS.length))
  );

  const captionText =
    phase === "complete"
      ? "PRAYED"
      : phase === "holding"
        ? "KEEP HOLDING"
        : phase === "error"
          ? "HOLD TO FINISH"
          : label;

  const isHolding = phase === "holding";
  const isError = phase === "error";
  const isComplete = phase === "complete";

  return (
    <div className="relative flex flex-col items-center shrink-0">
      <div className="relative flex items-center justify-end">
        {/* Expanding Prayer Pill (expands smoothly from the LEFT side during hold) */}
        <AnimatePresence>
          {isHolding && (
            <motion.div
              key="hail-mary-pill"
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, width: 0, scaleX: 0.72 }
              }
              animate={{ opacity: 1, width: "min(290px, 68vw)", scaleX: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, width: 0, scaleX: 0.78 }
              }
              transition={{
                duration: prefersReducedMotion ? 0.08 : 0.32,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ transformOrigin: "right center" }}
              className="absolute right-[66px] z-20 overflow-hidden rounded-2xl border border-emerald-700/35 bg-white/95 shadow-[0_14px_34px_-12px_rgba(6,78,59,0.28)] backdrop-blur-md"
              aria-live="polite"
            >
              <div className="w-[min(290px,66vw)] px-4 py-3 space-y-1.5 text-left">
                <p className="font-display text-[13px] leading-[1.45] text-[#28241F]">
                  {HAIL_MARY_WORDS.map((word, idx) => {
                    const shown = idx < revealedWordCount;
                    return (
                      <span
                        key={`${word}-${idx}`}
                        className={`transition-all duration-300 ${
                          shown
                            ? "text-emerald-950 font-medium opacity-100"
                            : "text-on-surface/20 opacity-75"
                        }`}
                      >
                        {word}
                        {idx < HAIL_MARY_WORDS.length - 1 ? " " : ""}
                      </span>
                    );
                  })}
                </p>

                {/* Subtle emerald recitation progress bar */}
                <div className="h-1 w-full rounded-full bg-emerald-900/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-700 transition-[width] duration-75"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Right-expanding Green Tick Badge on completion */}
        <AnimatePresence>
          {isComplete && (
            <motion.div
              key="pray-tick-expand"
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, width: 0, scale: 0.75 }
              }
              animate={{ opacity: 1, width: 56, scale: 1 }}
              exit={{ opacity: 0, width: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0.08 : 0.36,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ transformOrigin: "left center" }}
              className="flex h-14 items-center justify-center rounded-full bg-emerald-700 text-white shadow-[0_10px_24px_-8px_rgba(4,120,87,0.55)] overflow-hidden"
              aria-label="Prayer completed"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-6 shrink-0"
                aria-hidden="true"
              >
                <motion.path
                  d="M5 13l4 4L19 7"
                  initial={
                    prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }
                  }
                  animate={{ pathLength: 1 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.3,
                    delay: prefersReducedMotion ? 0 : 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </svg>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Fingerprint Circle (hidden once right-side tick takes its place) */}
        {!isComplete && (
          <motion.button
            key={isError ? `fp-err-${shakeKey}` : "fp-active"}
            ref={buttonRef}
            type="button"
            aria-label={
              isHolding
                ? "Keep holding to finish reciting the Hail Mary"
                : "Hold fingerprint to pray a Hail Mary for this intention"
            }
            onPointerDown={(e) => {
              if (e.button !== 0 && e.pointerType === "mouse") return;
              e.currentTarget.setPointerCapture?.(e.pointerId);
              beginHold();
            }}
            onPointerUp={endHold}
            onPointerCancel={endHold}
            onPointerLeave={endHold}
            onKeyDown={(e) => {
              if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                e.preventDefault();
                beginHold();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                endHold();
              }
            }}
            animate={
              isError && !prefersReducedMotion
                ? { x: [0, -5, 5, -4, 4, -2, 2, 0], scale: 1 }
                : isHolding && !prefersReducedMotion
                  ? { scale: 1.02, x: 0 }
                  : { scale: 1, x: 0 }
            }
            transition={
              isError
                ? { duration: 0.36, ease: "easeInOut" }
                : { type: "spring", stiffness: 420, damping: 26 }
            }
            style={{ touchAction: "none", userSelect: "none" }}
            className={`relative z-30 flex h-14 w-14 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              isError
                ? "border-red-600 bg-red-50 text-red-700 shadow-[0_0_0_4px_rgba(220,38,38,0.16)]"
                : isHolding
                  ? "border-emerald-700 bg-emerald-50 text-emerald-700 shadow-[0_0_0_6px_rgba(4,120,87,0.16),0_10px_22px_-8px_rgba(4,120,87,0.45)]"
                  : "border-primary/40 bg-white text-primary/90 hover:border-primary/70 hover:text-primary hover:shadow-[0_4px_12px_-4px_rgba(112,75,53,0.2)] shadow-xs"
            }`}
          >
            {/* Subtle idle breathing ring inviting the user to hold */}
            {!isHolding && !isError && !prefersReducedMotion && (
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.96, opacity: 0.35 }}
                animate={{ scale: [0.96, 1.12, 0.96], opacity: [0.3, 0, 0.3] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute inset-0 rounded-full border border-primary/25"
              />
            )}

            {/* Smooth radial progress ring while holding */}
            {isHolding && (
              <svg
                viewBox="0 0 60 60"
                className="pointer-events-none absolute -inset-1 h-[calc(100%+8px)] w-[calc(100%+8px)] -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="30"
                  cy="30"
                  r="27"
                  fill="none"
                  stroke="rgba(4, 120, 87, 0.16)"
                  strokeWidth="2.2"
                />
                <circle
                  cx="30"
                  cy="30"
                  r="27"
                  fill="none"
                  stroke="#047857"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 27}
                  strokeDashoffset={2 * Math.PI * 27 * (1 - progress)}
                />
              </svg>
            )}

            <motion.span
              className="relative z-10 inline-flex"
              animate={
                isHolding && !prefersReducedMotion
                  ? { scale: [1, 1.05, 1] }
                  : { scale: 1 }
              }
              transition={
                isHolding
                  ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
                  : { duration: 0.2 }
              }
            >
              <FingerprintIcon className="h-7 w-7" />
            </motion.span>
          </motion.button>
        )}
      </div>

      {/* Caption directly below the circle */}
      <span
        className={`mt-1.5 font-label text-[9px] uppercase tracking-[0.12em] whitespace-nowrap transition-colors duration-200 ${
          isComplete
            ? "text-emerald-800 font-semibold"
            : isError
              ? "text-red-700 font-semibold"
              : isHolding
                ? "text-emerald-800"
                : "text-on-surface-muted"
        }`}
      >
        {captionText}
      </span>
    </div>
  );
}
