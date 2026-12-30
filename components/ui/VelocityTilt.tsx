"use client";

import gsap from "gsap";
import React, { useCallback, useEffect, useRef } from "react";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface VelocityTiltSurfaceProps
  extends React.HTMLAttributes<HTMLDivElement> {
  draggable?: boolean;
  children: React.ReactNode;
}

/**
 * Lightweight GSAP velocity-tilt wrapper for drag-and-reorder cards.
 * Tilts dynamically based on drag speed and vertical scroll speed using
 * GPU-composited 3D perspective transforms and smooth spring-like settle.
 */
export function VelocityTiltSurface({
  draggable,
  onDrag,
  onDragOver,
  onDragEnd,
  onDrop,
  children,
  ...rest
}: VelocityTiltSurfaceProps) {
  const { prefersReducedMotion } = useMotionPrefs();
  const targetRef = useRef<HTMLDivElement | null>(null);
  const lastSampleRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  const settle = useCallback(() => {
    lastSampleRef.current = null;
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    const el = targetRef.current;
    if (!el || prefersReducedMotion) return;
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      rotate: 0,
      scale: 1,
      duration: 0.36,
      ease: "power3.out",
      overwrite: "auto",
      clearProps: "transform",
    });
  }, [prefersReducedMotion]);

  const applyVelocitySample = useCallback(
    (clientX: number, clientY: number, lift = true) => {
      if (prefersReducedMotion || (clientX === 0 && clientY === 0)) return;
      const el = targetRef.current;
      if (!el) return;

      const now = performance.now();
      const prev = lastSampleRef.current;
      lastSampleRef.current = { x: clientX, y: clientY, t: now };
      if (!prev) return;

      const dt = Math.max(8, now - prev.t);
      const vx = (clientX - prev.x) / dt;
      const vy = (clientY - prev.y) / dt;

      const rotateY = Math.max(-7.5, Math.min(7.5, vx * 5.2));
      const rotateX = Math.max(-6, Math.min(6, -vy * 4.5));
      const rotate = Math.max(-3.2, Math.min(3.2, vx * 2.4));

      gsap.to(el, {
        rotateX,
        rotateY,
        rotate,
        scale: lift ? 1.015 : 1,
        transformPerspective: 900,
        duration: 0.14,
        ease: "power2.out",
        overwrite: "auto",
      });

      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
      settleTimerRef.current = window.setTimeout(settle, 110);
    },
    [prefersReducedMotion, settle]
  );

  // Subtle tilt during active scrolling on reorderable lists
  useEffect(() => {
    if (prefersReducedMotion) return;
    let lastScrollY = window.scrollY;
    let lastT = performance.now();
    let timer: number | null = null;

    const onScroll = () => {
      const el = targetRef.current;
      if (!el) return;
      const now = performance.now();
      const dt = Math.max(12, now - lastT);
      const vy = (window.scrollY - lastScrollY) / dt;
      lastScrollY = window.scrollY;
      lastT = now;

      const clamped = Math.max(-3.2, Math.min(3.2, -vy * 1.4));
      if (Math.abs(clamped) < 0.08) return;

      gsap.to(el, {
        rotateX: clamped,
        transformPerspective: 1000,
        duration: 0.16,
        ease: "power2.out",
        overwrite: "auto",
      });

      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        gsap.to(el, {
          rotateX: 0,
          duration: 0.34,
          ease: "power3.out",
          overwrite: "auto",
          clearProps: "transform",
        });
      }, 95);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={targetRef}
      draggable={draggable}
      onDrag={(e) => {
        applyVelocitySample(e.clientX, e.clientY, true);
        onDrag?.(e);
      }}
      onDragOver={(e) => {
        applyVelocitySample(e.clientX, e.clientY, false);
        onDragOver?.(e);
      }}
      onDrop={(e) => {
        settle();
        onDrop?.(e);
      }}
      onDragEnd={(e) => {
        settle();
        onDragEnd?.(e);
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
