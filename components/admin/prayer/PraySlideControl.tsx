"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import {
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";

const DIGIT_STACK = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function RollingPrayerCount({
  value,
  justPrayed,
}: {
  value: number;
  justPrayed: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const formatted = Math.max(0, Math.floor(value)).toLocaleString("en-US");

  return (
    <span className="relative inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-baseline text-xs font-semibold tabular-nums leading-none overflow-hidden select-none transition-colors duration-300 ${
          justPrayed ? "text-primary" : "text-on-surface-muted"
        }`}
        aria-label={`${formatted} prayed`}
      >
        {formatted.split("").map((char, idx) => {
          const isDigit = char >= "0" && char <= "9";
          if (!isDigit) {
            return (
              <span key={`sep-${idx}`} className="leading-none">
                {char}
              </span>
            );
          }
          const digit = Number(char);
          return (
            <span
              key={`digit-${formatted.length - idx}`}
              className="relative inline-block h-[1.15em] w-[0.62em] overflow-hidden align-baseline"
            >
              <span
                className="flex flex-col items-center will-change-transform"
                style={{
                  transform: `translateY(-${digit * 10}%)`,
                  transition: prefersReduced
                    ? "none"
                    : "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                {DIGIT_STACK.map((n) => (
                  <span key={n} className="h-[1.15em] leading-[1.15em]">
                    {n}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
        <span className="ml-1 font-normal">prayed</span>
      </span>

      <AnimatePresence>
        {justPrayed && (
          <motion.span
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 4, scale: 0.88 }}
            animate={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: [0, 1, 1, 0], y: [4, -6, -14, -20], scale: [0.9, 1.05, 1, 0.96] }
            }
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="pointer-events-none inline-flex items-center gap-1 rounded-full bg-amber-100/95 px-2 py-0.5 font-label text-[10px] font-semibold uppercase tracking-wider text-primary shadow-sm border border-amber-300/60"
          >
            +1 Amen
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export function PraySlideControl({
  hasPrayed,
  authorName,
  onPrayComplete,
}: {
  hasPrayed: boolean;
  authorName: string;
  onPrayComplete: (origin: ParticleOriginSnapshot | null) => void;
}) {
  const prefersReduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [ratio, setRatio] = useState(0); // 0..1
  const completedRef = useRef(false);

  const THUMB_SIZE = 32;
  const COMPLETE_THRESHOLD = 0.86;

  const computeRatio = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const maxTravel = Math.max(1, rect.width - THUMB_SIZE - 8);
    const delta = clientX - rect.left - 4 - THUMB_SIZE / 2;
    return Math.min(1, Math.max(0, delta / maxTravel));
  };

  const triggerComplete = () => {
    if (completedRef.current || hasPrayed) return;
    completedRef.current = true;
    setDragging(false);
    setRatio(1);
    onPrayComplete(snapshotElementCenter(trackRef.current));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (hasPrayed || completedRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const next = computeRatio(e.clientX);
    setRatio(next);
    if (next >= COMPLETE_THRESHOLD) {
      triggerComplete();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || hasPrayed || completedRef.current) return;
    const next = computeRatio(e.clientX);
    setRatio(next);
    if (next >= COMPLETE_THRESHOLD) {
      triggerComplete();
    }
  };

  const handlePointerEnd = () => {
    if (!dragging || completedRef.current) return;
    setDragging(false);
    setRatio(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (hasPrayed) return;
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
      e.preventDefault();
      triggerComplete();
    }
  };

  if (hasPrayed) {
    return (
      <motion.div
        initial={prefersReduced ? false : { scale: 0.94, opacity: 0.85 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-amber-700/30 bg-gradient-to-r from-[#F9F2E7] via-[#F4E6D0] to-[#EFE0C7] px-4 text-xs font-medium text-[#5A3D28] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
      >
        <span aria-hidden="true" className="text-amber-800">
          ✟
        </span>
        <span className="font-label text-[11px] uppercase tracking-wider">
          Prayed · Amen
        </span>
      </motion.div>
    );
  }

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={`Slide to record a prayer for ${authorName}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
      className="relative inline-flex h-10 w-52 select-none items-center overflow-hidden rounded-full border border-primary/30 bg-gradient-to-b from-[#FAF7F2] to-[#EFE6DA] p-1 shadow-[inset_0_2px_4px_rgba(111,78,55,0.1)] touch-none cursor-grab active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {/* Warm spiritual progress fill */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#D9C2A7] via-[#C9A882] to-primary/85"
        style={{
          width: `calc(${Math.round(ratio * 100)}% + ${ratio > 0 ? 16 : 0}px)`,
          opacity: 0.28 + ratio * 0.55,
          transition: dragging ? "none" : "width 240ms ease, opacity 240ms ease",
        }}
      />

      {/* Centered prompt text */}
      <span
        className="pointer-events-none relative z-10 w-full pl-9 pr-3 text-center font-label text-[10px] font-medium uppercase tracking-wider transition-colors"
        style={{
          color: ratio > 0.52 ? "#3E2819" : "#6F4E37",
        }}
      >
        {ratio > 0.5 ? "Release / Amen…" : "Slide to pray (+1)"}
      </span>

      {/* Draggable thumb */}
      <div
        className="pointer-events-none relative z-20 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary shadow-[0_3px_8px_rgba(74,50,33,0.35),inset_0_1px_0_rgba(255,255,255,0.28)]"
        style={{
          position: "absolute",
          left: `calc(4px + ${ratio} * (100% - 40px))`,
          transition: dragging
            ? "none"
            : "left 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <span aria-hidden="true" className="text-xs leading-none">
          ✟
        </span>
      </div>
    </div>
  );
}
