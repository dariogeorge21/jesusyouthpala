"use client";

import { useEffect, useRef, useState } from "react";
import { MOTION_DURATIONS, MOTION_VIEWPORT } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface SectionIndexProps {
  target: number;
  label: string;
  className?: string;
}

export function SectionIndex({
  target,
  label,
  className = "",
}: SectionIndexProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const { prefersReducedMotion } = useMotionPrefs();
  const [displayNum, setDisplayNum] = useState(target);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || hasAnimated.current) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 || prefersReducedMotion) {
      hasAnimated.current = true;
      setDisplayNum(target);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !hasAnimated.current) {
            hasAnimated.current = true;
            observer.disconnect();

            const durationMs = MOTION_DURATIONS.base * 1000;
            const start = performance.now();

            const tick = (now: number) => {
              const elapsed = now - start;
              const progress = Math.min(1, elapsed / durationMs);
              const eased = 1 - Math.pow(1 - progress, 3);
              const val = Math.round(eased * target);
              setDisplayNum(val);
              if (progress < 1) {
                requestAnimationFrame(tick);
              }
            };

            setDisplayNum(0);
            requestAnimationFrame(tick);
          }
        }
      },
      { threshold: MOTION_VIEWPORT.threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, prefersReducedMotion]);

  const padded = String(displayNum).padStart(2, "0");

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {padded} — {label}
    </span>
  );
}
