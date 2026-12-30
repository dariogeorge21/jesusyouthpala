"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  emitCrudParticles,
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import { MOTION_DURATIONS, MOTION_EASINGS, MOTION_SPRINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";
import { Win10Spinner } from "./CmsLoadingIndicator";

export interface CmsFeedbackState {
  type: "ok" | "err";
  text: string;
  subtitle?: string;
  details?: string[];
}

function SuccessMorphTick({ feedbackKey }: { feedbackKey: string }) {
  const { prefersReducedMotion } = useMotionPrefs();
  const badgeRef = useRef<HTMLSpanElement | null>(null);
  const [phase, setPhase] = useState<"pulse" | "tick">(
    prefersReducedMotion ? "tick" : "pulse"
  );

  useEffect(() => {
    if (prefersReducedMotion) return;

    const timer = window.setTimeout(() => {
      setPhase("tick");
      emitCrudParticles("create", snapshotElementCenter(badgeRef.current));
    }, 260);

    return () => window.clearTimeout(timer);
  }, [feedbackKey, prefersReducedMotion]);

  return (
    <span
      ref={badgeRef}
      aria-hidden="true"
      className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600/15 border border-emerald-700/30 text-emerald-800"
    >
      <AnimatePresence mode="wait" initial={false}>
        {phase === "pulse" ? (
          <motion.span
            key="pulse-ring"
            initial={{ scale: 0.7, opacity: 0.5 }}
            animate={{ scale: 1.05, opacity: 1, rotate: 180 }}
            exit={{ scale: 0.65, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="h-3.5 w-3.5 rounded-full border-2 border-emerald-700 border-t-transparent"
          />
        ) : (
          <motion.svg
            key="check-tick"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 520, damping: 24 }
            }
            className="h-4 w-4 text-emerald-800"
          >
            <motion.path
              d="M5 13l4 4L19 7"
              initial={prefersReducedMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }
              }
            />
          </motion.svg>
        )}
      </AnimatePresence>
    </span>
  );
}

const SONNER_AUTO_DISMISS_MS = 3600;

export function CmsFeedbackBanner({
  feedback,
  onRetry,
  onDismiss,
}: {
  feedback: CmsFeedbackState | null;
  onRetry?: (() => Promise<void> | void) | null;
  onDismiss?: () => void;
}) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [retrying, setRetrying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [prevKey, setPrevKey] = useState("");
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const currentKey = feedback
    ? `${feedback.type}-${feedback.text}-${feedback.subtitle ?? ""}`
    : "";
  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    if (expanded) setExpanded(false);
    if (hovered) setHovered(false);
  }

  const isSuccessToast = feedback?.type === "ok";

  useEffect(() => {
    if (!isSuccessToast || hovered || expanded) return;
    const timer = window.setTimeout(() => {
      onDismissRef.current?.();
    }, SONNER_AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [isSuccessToast, currentKey, hovered, expanded]);

  const handleRetryClick = async () => {
    if (!onRetry || retrying) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  const hasDetails = Boolean(feedback?.details && feedback.details.length > 0);

  return (
    <>
      {/* Inline error banner (stays visible until resolved or dismissed) */}
      <AnimatePresence mode="wait">
        {feedback && feedback.type === "err" && (
          <motion.div
            key={currentKey}
            role="alert"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={
              prefersReducedMotion ? { duration: 0 } : MOTION_SPRINGS.banner
            }
            className="rounded-2xl border px-4 py-3.5 text-sm bg-error-surface text-error-ink border-red-800/35"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium leading-snug">{feedback.text}</p>
                {feedback.subtitle && (
                  <p className="text-xs opacity-80 mt-0.5">
                    {feedback.subtitle}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {onRetry && (
                  <button
                    type="button"
                    onClick={handleRetryClick}
                    disabled={retrying}
                    className={`cms-btn-press inline-flex items-center gap-1.5 rounded-lg bg-error-ink text-white px-3 py-1 font-label text-[10px] uppercase cursor-pointer disabled:opacity-70 ${
                      retrying ? "cms-btn-shimmer" : ""
                    }`}
                  >
                    {retrying && (
                      <Win10Spinner
                        size="sm"
                        className="text-white"
                        label="Retrying action"
                      />
                    )}
                    <span>{retrying ? "Retrying…" : "Retry"}</span>
                  </button>
                )}
                {onDismiss && (
                  <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Dismiss message"
                    className="cms-btn-press rounded-lg border border-current/25 px-2.5 py-1 font-label text-[10px] uppercase opacity-80 hover:opacity-100 cursor-pointer"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-right Sonner toast for success messages (auto-dismisses in 3.6s) */}
      <AnimatePresence mode="wait">
        {feedback && feedback.type === "ok" && (
          <motion.div
            key={currentKey}
            role="status"
            aria-live="polite"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            initial={
              prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, y: 12, scale: 0.97 }
            }
            transition={
              prefersReducedMotion ? { duration: 0 } : MOTION_SPRINGS.banner
            }
            className="fixed bottom-5 right-5 z-50 w-[min(calc(100vw-2rem),26rem)] overflow-hidden rounded-2xl cms-liquid-glass border-emerald-800/30 text-success-ink px-4 py-3.5 text-sm shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <SuccessMorphTick feedbackKey={currentKey} />
                <div className="min-w-0">
                  <p className="font-medium leading-snug">{feedback.text}</p>
                  {feedback.subtitle && (
                    <p className="text-xs opacity-80 mt-0.5 truncate">
                      {feedback.subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {hasDetails && (
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpanded((prev) => !prev)}
                    className="cms-btn-press rounded-lg border border-emerald-800/25 bg-soft-white/70 px-2.5 py-1 font-label text-[10px] uppercase opacity-90 hover:opacity-100 cursor-pointer"
                  >
                    {expanded ? "Hide ▴" : "Details ▾"}
                  </button>
                )}
                {onDismiss && (
                  <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Dismiss notification"
                    className="cms-btn-press rounded-lg border border-emerald-800/25 bg-soft-white/70 px-2 py-1 font-label text-[10px] uppercase opacity-80 hover:opacity-100 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <AnimatePresence initial={false}>
              {expanded && hasDetails && (
                <motion.div
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, height: 0 }
                  }
                  animate={{ opacity: 1, height: "auto" }}
                  exit={
                    prefersReducedMotion ? undefined : { opacity: 0, height: 0 }
                  }
                  transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
                  className="overflow-hidden"
                >
                  <ul className="mt-3 pt-2.5 border-t border-emerald-800/15 space-y-1 text-xs opacity-90">
                    {feedback.details!.map((item, idx) => (
                      <li key={idx} className="truncate">
                        • {item}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>

            {!prefersReducedMotion && !hovered && !expanded && (
              <motion.div
                key={`timer-${currentKey}`}
                aria-hidden="true"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{
                  duration: SONNER_AUTO_DISMISS_MS / 1000,
                  ease: "linear",
                }}
                className="absolute bottom-0 inset-x-0 h-[3px] origin-left bg-emerald-700/45"
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function CmsActionButton({
  type = "button",
  pending = false,
  disabled = false,
  variant = "primary",
  size = "md",
  magnetic,
  onClick,
  children,
  pendingLabel,
  className = "",
}: {
  type?: "button" | "submit" | "reset";
  pending?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger";
  size?: "sm" | "md";
  magnetic?: boolean;
  onClick?: () => void;
  children: ReactNode;
  pendingLabel?: string;
  className?: string;
}) {
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const enableMagnetic =
    (magnetic ?? variant === "primary") &&
    !prefersReducedMotion &&
    !isTouchDevice &&
    !disabled &&
    !pending;

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!enableMagnetic) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 9;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 7;
    setOffset({ x: dx, y: dy });
  };

  const resetOffset = () => {
    if (offset.x !== 0 || offset.y !== 0) {
      setOffset({ x: 0, y: 0 });
    }
  };

  const styleByVariant = {
    primary:
      "bg-primary text-on-primary hover:bg-on-secondary shadow-[0_2px_0_0_rgba(69,42,22,0.22)]",
    secondary:
      "border border-primary/30 bg-soft-white text-on-surface hover:bg-warm-sand shadow-[0_1px_0_0_rgba(111,78,55,0.12)]",
    danger:
      "border border-red-800/30 bg-soft-white text-error-ink hover:bg-error-surface",
  }[variant];

  const sizeClass =
    size === "sm"
      ? "rounded-lg px-3 py-1.5 text-[10px]"
      : "rounded-xl px-5 py-2.5 text-label-xs";

  return (
    <motion.button
      type={type}
      disabled={disabled || pending}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetOffset}
      animate={
        enableMagnetic ? { x: offset.x, y: offset.y } : { x: 0, y: 0 }
      }
      transition={{ type: "spring", stiffness: 320, damping: 22, mass: 0.6 }}
      whileTap={
        prefersReducedMotion || disabled || pending
          ? undefined
          : { scale: 0.96, y: 1, transition: MOTION_SPRINGS.tap }
      }
      aria-busy={pending || undefined}
      className={`cms-btn-press inline-flex items-center justify-center gap-2 font-label uppercase cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${sizeClass} ${styleByVariant} ${
        pending ? "cms-btn-shimmer" : ""
      } ${className}`}
    >
      {pending && (
        <Win10Spinner
          size="sm"
          className="text-current"
          label={pendingLabel || "Processing"}
        />
      )}
      <span>{pending && pendingLabel ? pendingLabel : children}</span>
    </motion.button>
  );
}

export function CmsListSkeleton({
  rows = 4,
  showHeader = true,
}: {
  rows?: number;
  showHeader?: boolean;
}) {
  return (
    <div
      className="rounded-deck border border-primary/20 bg-soft-white/80 p-6 space-y-4"
      aria-busy="true"
      aria-label="Loading list"
    >
      {showHeader && (
        <div className="flex items-center justify-between gap-4 border-b border-primary/15 pb-3">
          <div className="h-5 w-44 rounded-full cms-skeleton-shimmer" />
          <div className="h-4 w-20 rounded-full cms-skeleton-shimmer" />
        </div>
      )}
      <div className="divide-y divide-primary/10">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="py-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-xl cms-skeleton-shimmer shrink-0" />
              <div className="space-y-2 flex-1 max-w-md">
                <div className="h-4 w-2/3 rounded-full cms-skeleton-shimmer" />
                <div className="h-3 w-1/2 rounded-full cms-skeleton-shimmer" />
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="h-8 w-16 rounded-lg cms-skeleton-shimmer" />
              <div className="h-8 w-16 rounded-lg cms-skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CmsAnimatedRow({
  id,
  pending = false,
  children,
  className = "",
}: {
  id: string;
  pending?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const { prefersReducedMotion } = useMotionPrefs();

  return (
    <motion.div
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: pending ? 0.65 : 1, y: 0 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98 }}
      transition={{
        duration: prefersReducedMotion
          ? MOTION_DURATIONS.reduced
          : MOTION_DURATIONS.fast,
        ease: MOTION_EASINGS.reveal,
      }}
      data-row-id={id}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Smoothly crossfades resolved content when swapping out a route skeleton loader. */
export function CmsContentCrossfade({ children }: { children: ReactNode }) {
  const { prefersReducedMotion } = useMotionPrefs();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: prefersReducedMotion
          ? MOTION_DURATIONS.reduced
          : MOTION_DURATIONS.fast,
        ease: MOTION_EASINGS.reveal,
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Red hold-to-confirm action button for destructive operations (e.g. team deletion).
 * Press and hold (mouse, touch, or Space/Enter) fills the progress bar before firing `onConfirm`.
 */
export function HoldConfirmButton({
  label = "Delete",
  holdingLabel = "Hold",
  pendingLabel = "Deleting…",
  ariaLabel,
  holdDurationMs,
  pending = false,
  disabled = false,
  onConfirm,
  className = "",
}: {
  label?: string;
  holdingLabel?: string;
  pendingLabel?: string;
  ariaLabel: string;
  holdDurationMs?: number;
  pending?: boolean;
  disabled?: boolean;
  onConfirm: (origin: ParticleOriginSnapshot | null) => void | Promise<void>;
  className?: string;
}) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [holding, setHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [hintShortTap, setHintShortTap] = useState(false);

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const mountedRef = useRef(true);

  const duration = holdDurationMs ?? (prefersReducedMotion ? 240 : 850);
  const isDisabled = disabled || pending;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
      }
    };
  }, []);

  const stopHold = (showHintIfEarly = false) => {
    const wasHolding = rafRef.current !== null;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const elapsed = performance.now() - startTimeRef.current;
    setHolding(false);
    setHoldProgress(0);

    if (showHintIfEarly && wasHolding && elapsed > 30 && elapsed < duration) {
      setHintShortTap(true);
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
      }
      hintTimerRef.current = window.setTimeout(() => {
        if (mountedRef.current) setHintShortTap(false);
      }, 1400);
    }
  };

  const startHold = () => {
    if (isDisabled || rafRef.current !== null) return;
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setHintShortTap(false);
    setHolding(true);
    setHoldProgress(0);
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setHoldProgress(pct);

      if (elapsed >= duration) {
        rafRef.current = null;
        setHolding(false);
        setHoldProgress(100);
        const origin = snapshotElementCenter(buttonRef.current);
        void Promise.resolve(onConfirm(origin)).finally(() => {
          if (mountedRef.current) {
            setHoldProgress(0);
          }
        });
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      stopHold(true);
    }
  };

  return (
    <motion.button
      ref={buttonRef}
      type="button"
      disabled={isDisabled}
      aria-label={ariaLabel}
      aria-busy={pending || undefined}
      title="Press and hold to confirm deletion"
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        startHold();
      }}
      onPointerUp={() => stopHold(true)}
      onPointerLeave={() => {
        if (holding) stopHold(false);
      }}
      onPointerCancel={() => stopHold(false)}
      onBlur={() => {
        if (holding) stopHold(false);
      }}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      animate={
        prefersReducedMotion
          ? undefined
          : holding
            ? { scale: 0.96, y: 1.5 }
            : { scale: 1, y: 0 }
      }
      transition={{ type: "spring", stiffness: 460, damping: 30 }}
      className={`relative overflow-hidden select-none rounded-lg border border-red-800 bg-red-600 hover:bg-red-700 text-white px-3.5 py-1.5 font-label text-label-xs uppercase shadow-[0_1px_0_0_rgba(127,29,29,0.28)] transition-colors cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed ${
        pending ? "cms-btn-shimmer" : ""
      } ${className}`}
    >
      {/* Left-to-right crimson fill while holding */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-red-950/45 transition-[width] duration-75"
        style={{ width: `${holdProgress}%` }}
      />

      <span className="relative z-10 inline-flex items-center justify-center gap-1.5 tabular-nums">
        {pending ? (
          <>
            <Win10Spinner size="sm" className="text-white" label={pendingLabel} />
            <span>{pendingLabel}</span>
          </>
        ) : holding ? (
          <span>
            {holdingLabel} · {holdProgress}%
          </span>
        ) : hintShortTap ? (
          <span>Hold to Delete</span>
        ) : (
          <span>{label}</span>
        )}
      </span>
    </motion.button>
  );
}
