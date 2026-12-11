"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface MaskHeadingProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function MaskHeading({
  children,
  className = "",
  delay = 0,
}: MaskHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { prefersReducedMotion } = useMotionPrefs();
  const [state, setState] = useState<"idle" | "hidden" | "visible">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94 || prefersReducedMotion) {
      setState("visible");
      return;
    }

    setState("hidden");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState("visible");
            observer.disconnect();
          }
        }
      },
      { threshold: MOTION_VIEWPORT.threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const isHidden = state === "hidden";

  return (
    <h2 ref={ref} className={`overflow-hidden ${className}`}>
      <motion.span
        className="block"
        initial={false}
        animate={
          isHidden
            ? { y: prefersReducedMotion ? "0%" : "100%", opacity: 0 }
            : { y: "0%", opacity: 1 }
        }
        transition={{
          duration: prefersReducedMotion
            ? MOTION_DURATIONS.reduced
            : MOTION_DURATIONS.base,
          delay: prefersReducedMotion || isHidden ? 0 : delay,
          ease: MOTION_EASINGS.reveal,
        }}
      >
        {children}
      </motion.span>
    </h2>
  );
}
