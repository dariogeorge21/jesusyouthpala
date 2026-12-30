"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type SquashToggleSize = "sm" | "md" | "lg";
export type SquashToggleTone = "primary" | "emerald" | "amber";

interface SquashToggleTrackProps {
  checked: boolean;
  size?: SquashToggleSize;
  tone?: SquashToggleTone;
  pressed?: boolean;
  offClassName?: string;
  onClassName?: string;
  className?: string;
}

const SIZE_CONFIG: Record<
  SquashToggleSize,
  { track: string; knob: string; offX: number; onX: number }
> = {
  sm: { track: "h-5 w-9", knob: "h-3.5 w-3.5", offX: 2, onX: 18 },
  md: { track: "h-6 w-11", knob: "h-4 w-4", offX: 3, onX: 22 },
  lg: { track: "h-7 w-12", knob: "h-5 w-5", offX: 3, onX: 23 },
};

const TONE_ON: Record<SquashToggleTone, string> = {
  primary: "border-primary bg-primary",
  emerald: "border-emerald-700 bg-emerald-700",
  amber: "border-amber-700 bg-amber-700",
};

const TONE_OFF: Record<SquashToggleTone, string> = {
  primary: "border-primary/25 bg-[#E6DDD3]",
  emerald: "border-primary/25 bg-[#E6DDD3]",
  amber: "border-amber-700/25 bg-amber-200/80",
};

/**
 * Reusable tactile toggle track with smooth spring motion and squash-and-stretch
 * knob deformation on every state change.
 */
export function SquashToggleTrack({
  checked,
  size = "md",
  tone = "emerald",
  pressed = false,
  offClassName,
  onClassName,
  className = "",
}: SquashToggleTrackProps) {
  const prefersReduced = useReducedMotion();
  const [squashing, setSquashing] = useState(false);
  const isFirstRef = useRef(true);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isFirstRef.current) {
      isFirstRef.current = false;
      return;
    }
    if (prefersReduced) return;

    const raf = window.requestAnimationFrame(() => setSquashing(true));
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSquashing(false);
      timerRef.current = null;
    }, 210);

    return () => {
      window.cancelAnimationFrame(raf);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [checked, prefersReduced]);

  const cfg = SIZE_CONFIG[size];
  const isDeformed = !prefersReduced && (squashing || pressed);

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-200 ${cfg.track} ${
        checked
          ? (onClassName ?? TONE_ON[tone])
          : (offClassName ?? TONE_OFF[tone])
      } ${className}`}
    >
      <motion.span
        initial={false}
        animate={
          prefersReduced
            ? { x: checked ? cfg.onX : cfg.offX, scaleX: 1, scaleY: 1 }
            : {
                x: checked ? cfg.onX : cfg.offX,
                scaleX: isDeformed ? 1.32 : 1,
                scaleY: isDeformed ? 0.78 : 1,
              }
        }
        transition={{
          type: "spring",
          stiffness: 520,
          damping: 26,
          mass: 0.9,
        }}
        className={`inline-block rounded-full bg-white shadow-sm ${cfg.knob}`}
        style={{
          transformOrigin: checked ? "right center" : "left center",
        }}
      />
    </span>
  );
}
