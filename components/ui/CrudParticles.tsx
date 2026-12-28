"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

export type CrudParticleVariant = "create" | "update" | "delete";

export interface ParticleOriginSnapshot {
  x: number;
  y: number;
}

interface BurstInstance {
  id: number;
  variant: CrudParticleVariant;
  x: number;
  y: number;
}

const PARTICLE_EVENT = "jy:crud-particles";

const VARIANT_PALETTES: Record<CrudParticleVariant, readonly string[]> = {
  create: ["#6F4E37", "#064E3B", "#B5654A", "#9C7A5B"],
  update: ["#6F4E37", "#9C7A5B", "#79573F"],
  delete: ["#6F4E37", "#9C7A5B", "#7F1D1D"],
};

const CREATE_VECTORS = [
  { angle: 0, dist: 38, size: 5 },
  { angle: 36, dist: 28, size: 4 },
  { angle: 72, dist: 42, size: 5 },
  { angle: 108, dist: 30, size: 4 },
  { angle: 144, dist: 40, size: 5 },
  { angle: 180, dist: 34, size: 4 },
  { angle: 216, dist: 42, size: 5 },
  { angle: 252, dist: 28, size: 4 },
  { angle: 288, dist: 40, size: 5 },
  { angle: 324, dist: 32, size: 4 },
];

const UPDATE_VECTORS = [
  { angle: 0, dist: 22, size: 4 },
  { angle: 60, dist: 26, size: 4 },
  { angle: 120, dist: 22, size: 3.5 },
  { angle: 180, dist: 24, size: 4 },
  { angle: 240, dist: 26, size: 3.5 },
  { angle: 300, dist: 22, size: 4 },
];

const DELETE_VECTORS = [
  { dx: -38, dy: -16, size: 5 },
  { dx: -24, dy: 14, size: 4 },
  { dx: -12, dy: -26, size: 4 },
  { dx: 8, dy: -24, size: 5 },
  { dx: 26, dy: -14, size: 4 },
  { dx: 40, dy: 12, size: 5 },
  { dx: -30, dy: 22, size: 4 },
  { dx: 18, dy: 24, size: 4 },
];

/** Capture center coordinates safely before an element is removed from the DOM. */
export function snapshotElementCenter(
  el?: HTMLElement | null
): ParticleOriginSnapshot | null {
  if (typeof window === "undefined") return null;
  if (!el || typeof el.getBoundingClientRect !== "function") return null;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

/**
 * Emit subtle CRUD particle feedback ONLY after the backend confirms success.
 */
export function emitCrudParticles(
  variant: CrudParticleVariant,
  target?: HTMLElement | ParticleOriginSnapshot | null
) {
  if (typeof window === "undefined") return;
  let x = window.innerWidth / 2;
  let y = Math.min(260, window.innerHeight * 0.28);

  if (target) {
    if ("x" in target && "y" in target) {
      x = target.x;
      y = target.y;
    } else if (typeof target.getBoundingClientRect === "function") {
      const snap = snapshotElementCenter(target);
      if (snap) {
        x = snap.x;
        y = snap.y;
      }
    }
  }

  window.dispatchEvent(
    new CustomEvent<Omit<BurstInstance, "id">>(PARTICLE_EVENT, {
      detail: { variant, x, y },
    })
  );
}

export function CrudParticleOverlay() {
  const { prefersReducedMotion } = useMotionPrefs();
  const [bursts, setBursts] = useState<BurstInstance[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const timers = timersRef.current;

    const handleEvent = (e: Event) => {
      if (prefersReducedMotion) return;
      const detail = (e as CustomEvent<Omit<BurstInstance, "id">>).detail;
      if (!detail) return;

      const id = nextIdRef.current++;
      const durationMs = detail.variant === "update" ? 540 : 680;

      setBursts((prev) => [...prev.slice(-3), { ...detail, id }]);

      const timer = window.setTimeout(() => {
        timers.delete(timer);
        setBursts((prev) => prev.filter((item) => item.id !== id));
      }, durationMs);
      timers.add(timer);
    };

    window.addEventListener(PARTICLE_EVENT, handleEvent);
    return () => {
      window.removeEventListener(PARTICLE_EVENT, handleEvent);
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion || bursts.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[70] pointer-events-none overflow-hidden"
    >
      {bursts.map((burst) => {
        const palette = VARIANT_PALETTES[burst.variant];

        return (
          <div
            key={burst.id}
            style={{ left: burst.x, top: burst.y }}
            className="fixed -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          >
            {/* Subtle expanding halo ring */}
            <motion.span
              initial={{ scale: 0.55, opacity: 0.55 }}
              animate={{ scale: burst.variant === "delete" ? 1.25 : 1.55, opacity: 0 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              style={{
                borderColor: palette[0],
              }}
              className="block w-10 h-10 -ml-5 -mt-5 rounded-full border"
            />

            {burst.variant === "create" &&
              CREATE_VECTORS.map((vec, i) => {
                const rad = (vec.angle * Math.PI) / 180;
                const tx = Math.cos(rad) * vec.dist;
                const ty = Math.sin(rad) * vec.dist - 6;
                return (
                  <motion.span
                    key={i}
                    initial={{ x: 0, y: 0, scale: 0.4, opacity: 0.95 }}
                    animate={{ x: tx, y: ty, scale: 0.15, opacity: 0 }}
                    transition={{
                      duration: 0.58,
                      ease: [0.22, 1, 0.36, 1],
                      delay: i * 0.012,
                    }}
                    style={{
                      width: vec.size,
                      height: vec.size,
                      backgroundColor: palette[i % palette.length],
                    }}
                    className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full"
                  />
                );
              })}

            {burst.variant === "update" &&
              UPDATE_VECTORS.map((vec, i) => {
                const rad = (vec.angle * Math.PI) / 180;
                const tx = Math.cos(rad) * vec.dist;
                const ty = Math.sin(rad) * vec.dist;
                return (
                  <motion.span
                    key={i}
                    initial={{ x: tx * 0.35, y: ty * 0.35, scale: 0.85, opacity: 0.85 }}
                    animate={{ x: tx, y: ty - 5, scale: 0.2, opacity: 0 }}
                    transition={{
                      duration: 0.45,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{
                      width: vec.size,
                      height: vec.size,
                      backgroundColor: palette[i % palette.length],
                    }}
                    className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full"
                  />
                );
              })}

            {burst.variant === "delete" &&
              DELETE_VECTORS.map((vec, i) => (
                <motion.span
                  key={i}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 0.85 }}
                  animate={{
                    x: vec.dx,
                    y: vec.dy + 14,
                    scale: 0.1,
                    opacity: 0,
                  }}
                  transition={{
                    duration: 0.56,
                    ease: [0.22, 1, 0.36, 1],
                    delay: i * 0.015,
                  }}
                  style={{
                    width: vec.size,
                    height: vec.size,
                    backgroundColor: palette[i % palette.length],
                  }}
                  className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full"
                />
              ))}
          </div>
        );
      })}
    </div>
  );
}
