"use client";

import {
  Children,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { motion } from "motion/react";
import {
  MOTION_DISTANCES,
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_STAGGER,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

export type RevealDirection = "up" | "fade" | "mask";

interface RevealProps {
  children: ReactNode;
  direction?: RevealDirection;
  delay?: number;
  stagger?: number;
  className?: string;
}

export function Reveal({
  children,
  direction = "up",
  delay = 0,
  stagger,
  className = "",
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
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
  const duration = prefersReducedMotion
    ? MOTION_DURATIONS.reduced
    : MOTION_DURATIONS.base;

  const yOffset = prefersReducedMotion
    ? 0
    : direction === "up"
      ? MOTION_DISTANCES.revealOffset
      : direction === "mask"
        ? 36
        : 0;

  if (stagger !== undefined) {
    const items = Children.toArray(children);
    return (
      <div ref={ref} className={className}>
        {items.map((child, idx) => (
          <motion.div
            key={idx}
            initial={false}
            animate={
              isHidden
                ? { opacity: 0, y: yOffset }
                : { opacity: 1, y: 0 }
            }
            transition={{
              duration,
              delay: prefersReducedMotion || isHidden ? 0 : delay + idx * stagger,
              ease: MOTION_EASINGS.reveal,
            }}
          >
            {child}
          </motion.div>
        ))}
      </div>
    );
  }

  if (direction === "mask") {
    return (
      <div ref={ref} className={`overflow-hidden ${className}`}>
        <motion.div
          initial={false}
          animate={
            isHidden
              ? { opacity: 0, y: prefersReducedMotion ? "0%" : "100%" }
              : { opacity: 1, y: "0%" }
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
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={false}
      animate={isHidden ? { opacity: 0, y: yOffset } : { opacity: 1, y: 0 }}
      transition={{
        duration,
        delay: prefersReducedMotion || isHidden ? 0 : delay,
        ease: MOTION_EASINGS.reveal,
      }}
    >
      {children}
    </motion.div>
  );
}

export function RevealStaggerItem({
  children,
  index,
  stagger = MOTION_STAGGER.default,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  index: number;
  stagger?: number;
  delay?: number;
  className?: string;
}) {
  return (
    <Reveal
      direction="up"
      delay={delay + index * stagger}
      className={className}
    >
      {children}
    </Reveal>
  );
}
