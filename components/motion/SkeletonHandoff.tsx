"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { MOTION_DURATIONS, MOTION_EASINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

/**
 * Seamless skeleton-to-content handoff wrapper for server-rendered pages.
 * Crossfades resolved content cleanly into place with a subtle GPU-composited
 * lift and zero layout shift (CLS).
 */
export function SkeletonHandoff({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { prefersReducedMotion } = useMotionPrefs();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: MOTION_DURATIONS.fast,
        ease: MOTION_EASINGS.reveal,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
