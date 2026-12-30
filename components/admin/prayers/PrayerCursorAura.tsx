"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export function PrayerCursorAura({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const prefersReduced = useReducedMotion();
  const auraRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (prefersReduced || typeof window === "undefined") return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer) return;

    const container = containerRef.current;
    if (!container) return;

    let rafId: number | null = null;
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let visible = false;
    let hoveringInteractive = false;

    const update = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;

      if (auraRef.current) {
        const scale = hoveringInteractive ? 1.35 : 1;
        auraRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%) scale(${scale})`;
        auraRef.current.style.opacity = visible ? "1" : "0";
      }

      if (visible) {
        rafId = window.requestAnimationFrame(update);
      } else {
        rafId = null;
      }
    };

    const handleMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      const el = e.target as HTMLElement | null;
      hoveringInteractive = Boolean(
        el?.closest("button, a, input, textarea, select, [role='button'], [role='switch']")
      );

      if (!visible) {
        visible = true;
        currentX = targetX;
        currentY = targetY;
        setEnabled(true);
      }
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    const handleLeave = () => {
      visible = false;
      if (auraRef.current) {
        auraRef.current.style.opacity = "0";
      }
    };

    container.addEventListener("pointermove", handleMove, { passive: true });
    container.addEventListener("pointerleave", handleLeave, { passive: true });

    return () => {
      container.removeEventListener("pointermove", handleMove);
      container.removeEventListener("pointerleave", handleLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [containerRef, prefersReduced]);

  if (prefersReduced) return null;

  return (
    <div
      ref={auraRef}
      aria-hidden="true"
      className={`pointer-events-none fixed left-0 top-0 z-50 h-7 w-7 rounded-full border border-[#28241F]/30 bg-[#28241F]/[0.04] transition-[opacity,width,height] duration-150 ${
        enabled ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}
