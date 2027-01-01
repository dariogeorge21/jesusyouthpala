"use client";

import { useEffect, useRef } from "react";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface FollowTextWordProps {
  word: string;
  className?: string;
  as?: "h1" | "span";
  ariaHidden?: boolean;
}

interface LetterPhysics {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const PROXIMITY_RADIUS = 360;
const MAX_PULL_PX = 7.5;
const SPRING_STIFFNESS = 0.085;
const SPRING_DAMPING = 0.78;

/**
 * Renders a display word whose individual letters gently gravitate toward
 * the cursor using a zero-rerender requestAnimationFrame spring loop.
 */
export function FollowTextWord({
  word,
  className = "",
  as = "span",
  ariaHidden,
}: FollowTextWordProps) {
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();
  const containerRef = useRef<HTMLElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    if (prefersReducedMotion || isTouchDevice) {
      letterRefs.current.forEach((el) => {
        if (el) el.style.transform = "";
      });
      return;
    }

    const letters = word.split("");
    const states: LetterPhysics[] = letters.map(() => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
    }));

    let rafId = 0;

    const tick = () => {
      rafId = 0;
      const pointer = pointerRef.current;
      let anyMoving = false;

      letterRefs.current.forEach((el, idx) => {
        if (!el || !states[idx]) return;

        let targetX = 0;
        let targetY = 0;

        if (pointer.active) {
          const rect = el.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.5;
          const dx = pointer.x - cx;
          const dy = pointer.y - cy;
          const dist = Math.hypot(dx, dy);

          if (dist < PROXIMITY_RADIUS && dist > 0.5) {
            const falloff = Math.pow(1 - dist / PROXIMITY_RADIUS, 1.6);
            targetX = (dx / dist) * MAX_PULL_PX * falloff;
            targetY = (dy / dist) * MAX_PULL_PX * falloff;
          }
        }

        const st = states[idx];
        st.vx = (st.vx + (targetX - st.x) * SPRING_STIFFNESS) * SPRING_DAMPING;
        st.vy = (st.vy + (targetY - st.y) * SPRING_STIFFNESS) * SPRING_DAMPING;
        st.x += st.vx;
        st.y += st.vy;

        if (
          Math.abs(st.x) > 0.03 ||
          Math.abs(st.y) > 0.03 ||
          Math.abs(st.vx) > 0.02 ||
          Math.abs(st.vy) > 0.02
        ) {
          anyMoving = true;
          el.style.transform = `translate3d(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px, 0)`;
        } else if (st.x !== 0 || st.y !== 0) {
          st.x = 0;
          st.y = 0;
          st.vx = 0;
          st.vy = 0;
          el.style.transform = "";
        }
      });

      if (anyMoving || pointer.active) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const ensureLoop = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      pointerRef.current.active = true;
      ensureLoop();
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
      ensureLoop();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [word, prefersReducedMotion, isTouchDevice]);

  const Tag = as;

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        containerRef.current = node;
      }}
      aria-label={ariaHidden ? undefined : word}
      aria-hidden={ariaHidden}
      className={className}
    >
      {word.split("").map((char, idx) => (
        <span
          key={`${char}-${idx}`}
          ref={(node) => {
            letterRefs.current[idx] = node;
          }}
          aria-hidden="true"
          className="inline-block will-change-transform"
        >
          {char}
        </span>
      ))}
    </Tag>
  );
}
