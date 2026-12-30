"use client";

import { AnimatePresence, motion } from "motion/react";
import { MOTION_DURATIONS, MOTION_EASINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface CrossLoadingOverlayProps {
  visible: boolean;
  destinationLabel?: string;
}

export function CrossLoadingOverlay({
  visible,
  destinationLabel = "your workspace",
}: CrossLoadingOverlayProps) {
  const { prefersReducedMotion } = useMotionPrefs();

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="cross-auth-overlay"
          role="status"
          aria-live="polite"
          aria-label={`Credentials confirmed. Entering ${destinationLabel}`}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.24 }}
          className="fixed inset-0 z-50 flex items-center justify-center px-5 bg-[#F7F3EE]/68 backdrop-blur-[8px]"
        >
          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, y: 12, scale: 0.95 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, y: -6, scale: 0.97 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : MOTION_DURATIONS.base,
              ease: MOTION_EASINGS.reveal,
            }}
            className="w-full max-w-sm cms-exode-liquid-modal px-8 py-9 flex flex-col items-center text-center gap-5"
          >
            <div className="relative z-10 flex flex-col items-center gap-5 w-full">
              {/* Reverent animated Latin Cross with warm pulsing halo */}
              <div className="relative flex h-24 w-24 items-center justify-center">
                {!prefersReducedMotion && (
                  <motion.span
                    aria-hidden="true"
                    initial={{ scale: 0.8, opacity: 0.25 }}
                    animate={{
                      scale: [0.88, 1.18, 0.88],
                      opacity: [0.22, 0.45, 0.22],
                    }}
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(167,124,91,0.38)_0%,rgba(112,75,53,0.12)_48%,transparent_72%)]"
                  />
                )}

                <span
                  aria-hidden="true"
                  className="absolute inset-2 rounded-full border border-primary/15"
                />

                {!prefersReducedMotion && (
                  <motion.svg
                    aria-hidden="true"
                    viewBox="0 0 96 96"
                    className="absolute inset-0 h-full w-full"
                    initial={{ rotate: 0 }}
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 5.5,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  >
                    <circle
                      cx="48"
                      cy="48"
                      r="41"
                      fill="none"
                      stroke="rgba(112, 75, 53, 0.24)"
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      strokeDasharray="48 210"
                    />
                  </motion.svg>
                )}

                <svg
                  viewBox="0 0 64 64"
                  className="relative h-14 w-14 text-primary"
                  fill="none"
                  aria-hidden="true"
                >
                  {/* Vertical beam */}
                  <motion.line
                    x1="32"
                    y1="8"
                    x2="32"
                    y2="56"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    initial={
                      prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }
                    }
                    animate={{ pathLength: 1 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.45,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                  {/* Horizontal beam */}
                  <motion.line
                    x1="15"
                    y1="24"
                    x2="49"
                    y2="24"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    initial={
                      prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }
                    }
                    animate={{ pathLength: 1 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.36,
                      delay: prefersReducedMotion ? 0 : 0.28,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                  {/* Subtle inner light shimmer at the crossing */}
                  <motion.circle
                    cx="32"
                    cy="24"
                    r="3.2"
                    fill="#F7F3EE"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0.9, scale: 1 }
                        : { opacity: 0, scale: 0.4 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 0.9, scale: 1 }
                        : {
                            opacity: [0, 0.95, 0.55, 0.95],
                            scale: [0.4, 1.1, 0.9, 1.05],
                          }
                    }
                    transition={{
                      duration: prefersReducedMotion ? 0 : 1.6,
                      delay: prefersReducedMotion ? 0 : 0.55,
                      repeat: prefersReducedMotion ? 0 : Infinity,
                      ease: "easeInOut",
                    }}
                  />
                </svg>
              </div>

              <div className="space-y-1.5">
                <p className="font-display text-2xl leading-snug text-[#28241F]">
                  Welcome Back
                </p>
                <p className="font-body text-xs text-[#5E4A3B]">
                  Entering {destinationLabel}…
                </p>
              </div>

              <div className="w-36 h-1 rounded-full bg-primary/15 overflow-hidden">
                {prefersReducedMotion ? (
                  <div className="h-full w-full bg-primary rounded-full" />
                ) : (
                  <motion.div
                    initial={{ scaleX: 0.08 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: 0.95,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="h-full w-full origin-left bg-primary rounded-full"
                  />
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
