"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { isAdminWorkspacePath } from "@/lib/auth/workspaces";
import { MOTION_DURATIONS, MOTION_EASINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

export function Win10Spinner({
  size = "md",
  className = "text-primary",
  label = "Loading",
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}) {
  const dimensions =
    size === "sm"
      ? { box: "w-4 h-4", dot: "w-[3px] h-[3px]" }
      : size === "lg"
        ? { box: "w-12 h-12", dot: "w-2 h-2" }
        : { box: "w-7 h-7", dot: "w-1.5 h-1.5" };

  return (
    <span
      role="status"
      aria-label={label}
      className={`win10-spinner shrink-0 ${dimensions.box} ${className}`}
    >
      {[0, 1, 2, 3, 4].map((idx) => (
        <span key={idx} className="win10-dot-track">
          <span className={`win10-dot ${dimensions.dot}`} />
        </span>
      ))}
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function CmsCompletionBar({
  progress,
  label = "Loading workspace",
  showPercent = true,
}: {
  progress: number;
  label?: string;
  showPercent?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, progress));
  const rounded = Math.round(clamped);

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-[11px] uppercase text-on-surface-muted">
          {label}
        </span>
        {showPercent && (
          <span className="font-meta text-xs font-medium text-on-surface tabular-nums">
            {rounded}%
          </span>
        )}
      </div>
      <div
        role="progressbar"
        aria-valuenow={rounded}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-1.5 w-full rounded-full bg-primary/15 overflow-hidden"
      >
        <div
          className="cms-progress-fill h-full w-full rounded-full bg-primary"
          style={{ transform: `scaleX(${clamped / 100})` }}
        />
      </div>
    </div>
  );
}

const ADMIN_TAB_LABELS: Record<string, string> = {
  "": "Overview",
  overview: "Overview",
  teams: "Teams",
  "team-members": "Groups & Members",
  gatherings: "Gatherings",
  activities: "Activities & Announcements",
  gallery: "Gallery",
  "prayer-corner": "Prayer Corner",
  prayers: "Prayers",
  materials: "Materials",
  media: "Media & Storage",
  access: "Access & Permissions",
};

function resolveRouteTabName(href: string, explicitLabel?: string): string {
  const cleanedExplicit = explicitLabel?.trim();
  if (cleanedExplicit) return cleanedExplicit;

  const cleanPath = href.split("?")[0]?.split("#")[0] ?? "";
  const segments = cleanPath.split("/").filter(Boolean);
  if (segments.length === 0) return "Workspace";

  // Handle /portal/[teamSlug]/[tab] or /[workspace]/[tab]
  const tabSegment =
    segments[0] === "portal" ? (segments[2] ?? "") : (segments[1] ?? "");

  const known = ADMIN_TAB_LABELS[tabSegment.toLowerCase()];
  if (known) return known;

  return tabSegment
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function dispatchCmsRouteLoading(href: string, label?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("cms:route-loading", { detail: { href, label } })
  );
}

/**
 * Computes continuous asymptotic progress approaching 99.1% without stalling at 94%.
 */
function computeAsymptoticProgress(
  startValue: number,
  elapsedMs: number,
  tauMs = 1900
): number {
  const ceiling = 99.1;
  const val = ceiling - (ceiling - startValue) * Math.exp(-elapsedMs / tauMs);
  return Math.min(99, Math.max(startValue, val));
}

/**
 * Tracks route transitions inside admin workspaces with a centered Windows 10
 * orbiting spinner, continuous 0->99->100 completion bar, and delayed recovery prompt.
 */
export function CmsRouteTransitionBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { prefersReducedMotion } = useMotionPrefs();

  const [visible, setVisible] = useState(false);
  const [targetLabel, setTargetLabel] = useState("Workspace");
  const [displayPercent, setDisplayPercent] = useState(0);
  const [delayed, setDelayed] = useState(false);
  const [reloading, setReloading] = useState(false);

  const prevPathnameRef = useRef(pathname);
  const topBarRef = useRef<HTMLDivElement | null>(null);
  const cardBarRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const delayTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const lastReportedIntRef = useRef(-1);

  const applyProgressVisuals = useCallback((pct: number) => {
    const clamped = Math.max(0, Math.min(100, pct));
    progressRef.current = clamped;
    const scale = `scaleX(${(clamped / 100).toFixed(4)})`;
    if (topBarRef.current) topBarRef.current.style.transform = scale;
    if (cardBarRef.current) cardBarRef.current.style.transform = scale;

    const whole = Math.round(clamped);
    if (whole !== lastReportedIntRef.current) {
      lastReportedIntRef.current = whole;
      setDisplayPercent(whole);
    }
  }, []);

  const stopLoops = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (delayTimerRef.current !== null) {
      window.clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const startTransitionFeedback = (href: string, explicitLabel?: string) => {
      if (!href || !isAdminWorkspacePath(href) || href === pathname) {
        return;
      }

      stopLoops();
      setTargetLabel(resolveRouteTabName(href, explicitLabel));
      setVisible(true);
      setDelayed(false);
      setReloading(false);

      const startPct = 14;
      const startTime = performance.now();
      lastReportedIntRef.current = -1;
      applyProgressVisuals(startPct);

      const tick = (now: number) => {
        const nextPct = computeAsymptoticProgress(startPct, now - startTime);
        applyProgressVisuals(nextPct);
        rafRef.current = window.requestAnimationFrame(tick);
      };
      rafRef.current = window.requestAnimationFrame(tick);

      delayTimerRef.current = window.setTimeout(() => {
        setDelayed(true);
      }, 3500);
    };

    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (!href || target.target === "_blank") {
        return;
      }
      startTransitionFeedback(href);
    };

    const handleCustomLoading = (e: Event) => {
      const detail = (e as CustomEvent<{ href?: string; label?: string }>)
        .detail;
      if (detail?.href) {
        startTransitionFeedback(detail.href, detail.label);
      }
    };

    document.addEventListener("click", handleClick, true);
    window.addEventListener("cms:route-loading", handleCustomLoading);
    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("cms:route-loading", handleCustomLoading);
      stopLoops();
    };
  }, [pathname, applyProgressVisuals, stopLoops]);

  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    if (!visible) return;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (delayTimerRef.current !== null) {
      window.clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }

    const fromPct = progressRef.current;
    const finishStart = performance.now();
    const finishDuration = prefersReducedMotion ? 40 : 220;

    const finishTick = (now: number) => {
      const t = Math.min(1, (now - finishStart) / finishDuration);
      const eased = 1 - Math.pow(1 - t, 3);
      applyProgressVisuals(fromPct + (100 - fromPct) * eased);

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(finishTick);
        return;
      }

      rafRef.current = null;
      setDelayed(false);
      setReloading(false);
      hideTimerRef.current = window.setTimeout(() => {
        setVisible(false);
        progressRef.current = 0;
        lastReportedIntRef.current = -1;
      }, 150);
    };

    rafRef.current = window.requestAnimationFrame(finishTick);
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, [pathname, visible, prefersReducedMotion, applyProgressVisuals]);

  const handleRefresh = () => {
    setReloading(true);
    router.refresh();
    window.location.reload();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="cms-route-loader"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
          className={`fixed inset-0 z-50 flex items-center justify-center px-4 transition-all duration-300 ${
            delayed
              ? "bg-[#F7F3EE]/58 backdrop-blur-[6px] pointer-events-auto"
              : "bg-[#F7F3EE]/34 backdrop-blur-[3.5px] pointer-events-none"
          }`}
        >
          {/* Top hairline GPU-composited progress track */}
          <div className="fixed top-0 inset-x-0 h-1 w-full bg-primary/15 overflow-hidden pointer-events-none">
            <div
              ref={topBarRef}
              className="cms-progress-fill h-full w-full bg-primary"
              style={{ transform: `scaleX(${displayPercent / 100})` }}
            />
          </div>

          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4, scale: 0.97 }}
            transition={{
              duration: prefersReducedMotion ? 0 : MOTION_DURATIONS.fast,
              ease: MOTION_EASINGS.reveal,
            }}
            className="pointer-events-auto w-full max-w-sm cms-exode-liquid-modal px-7 py-6 flex flex-col items-center text-center gap-3.5"
          >
            <div className="relative z-10 flex flex-col items-center gap-3.5 w-full">
            <Win10Spinner
              size={delayed ? "md" : "sm"}
              label={
                delayed
                  ? "Please wait while we load"
                  : `Opening ${targetLabel}`
              }
            />
            <div className="w-full space-y-1.5">
              <p className="font-display text-xl leading-snug text-[#28241F]">
                {delayed
                  ? "Please wait while we load"
                  : `Opening ${targetLabel}`}
              </p>
              <p className="font-body text-xs text-[#5E4A3B] tabular-nums">
                {delayed
                  ? `This is taking a little longer than usual (${displayPercent}%). Thank you for your patience.`
                  : `Loading your view · ${displayPercent}%`}
              </p>
            </div>

            <div className="w-full h-1.5 rounded-full bg-primary/15 overflow-hidden">
              <div
                ref={cardBarRef}
                className="cms-progress-fill h-full w-full rounded-full bg-primary"
                style={{ transform: `scaleX(${displayPercent / 100})` }}
              />
            </div>

            {delayed && (
              <button
                type="button"
                onClick={handleRefresh}
                disabled={reloading}
                className={`cms-btn-press mt-1 inline-flex items-center gap-2 rounded-xl bg-primary text-on-primary px-4 py-2 font-label text-label-xs uppercase hover:bg-on-secondary cursor-pointer ${
                  reloading ? "cms-btn-shimmer" : ""
                }`}
              >
                {reloading && (
                  <Win10Spinner
                    size="sm"
                    className="text-on-primary"
                    label="Refreshing"
                  />
                )}
                <span>{reloading ? "Refreshing…" : "Try Refreshing"}</span>
              </button>
            )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Progressive workspace loading view used by workspace `loading.tsx` during server streaming.
 * Uses continuous asymptotic progress toward 99% (never freezing at 94%) + staggered skeletons.
 */
export function CmsWorkspaceLoading() {
  const router = useRouter();
  const [sectionName, setSectionName] = useState("Workspace");
  const [progress, setProgress] = useState(14);
  const [stageStep, setStageStep] = useState(1);
  const [isDelayed, setIsDelayed] = useState(false);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    const startTime = performance.now();
    let lastShown = 14;
    const rafIdInit = window.requestAnimationFrame(() => {
      setSectionName(resolveRouteTabName(window.location.pathname));
    });
    let rafId = 0;

    const tick = (now: number) => {
      const next = computeAsymptoticProgress(14, now - startTime, 2100);
      const rounded = Math.round(next);
      if (rounded !== lastShown) {
        lastShown = rounded;
        setProgress(next);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    const step2Timer = window.setTimeout(() => setStageStep(2), 220);
    const step3Timer = window.setTimeout(() => setStageStep(3), 460);
    const delayTimer = window.setTimeout(() => setIsDelayed(true), 3500);

    return () => {
      window.cancelAnimationFrame(rafIdInit);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(step2Timer);
      window.clearTimeout(step3Timer);
      window.clearTimeout(delayTimer);
    };
  }, []);

  const stageLabel = isDelayed
    ? "Please wait while we load — taking longer than usual…"
    : progress < 40
      ? "Verifying session & permissions…"
      : progress < 78
        ? "Loading module records…"
        : "Finalizing workspace view…";

  const handleTryRefresh = () => {
    setReloading(true);
    router.refresh();
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-deck cms-liquid-glass p-7 sm:p-10 flex flex-col items-center text-center gap-5">
        <Win10Spinner size="lg" label={stageLabel} />
        <div className="w-full max-w-md space-y-2.5">
          <p className="font-display text-xl text-on-surface">
            {isDelayed ? "Please wait while we load" : `Preparing ${sectionName}`}
          </p>
          <CmsCompletionBar progress={progress} label={stageLabel} />
        </div>

        {isDelayed && (
          <div className="mt-1 flex flex-col items-center gap-2.5">
            <p className="text-xs text-on-surface-muted max-w-sm">
              Your connection or database response is taking longer than expected.
            </p>
            <button
              type="button"
              onClick={handleTryRefresh}
              disabled={reloading}
              className={`cms-btn-press inline-flex items-center gap-2 rounded-xl bg-primary text-on-primary px-4 py-2 font-label text-label-xs uppercase hover:bg-on-secondary cursor-pointer ${
                reloading ? "cms-btn-shimmer" : ""
              }`}
            >
              {reloading && (
                <Win10Spinner
                  size="sm"
                  className="text-on-primary"
                  label="Refreshing"
                />
              )}
              <span>{reloading ? "Refreshing…" : "Try Refreshing"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Progressive Skeleton Rows matching zero-gapped numbered list layout */}
      <div
        className={`rounded-deck border border-primary/15 bg-soft-white/75 overflow-hidden divide-y divide-primary/10 transition-opacity duration-300 ${
          stageStep >= 2 ? "opacity-100" : "opacity-35"
        }`}
      >
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="px-6 py-4 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div className="h-4 w-6 rounded cms-skeleton-shimmer shrink-0" />
              <div className="space-y-2 flex-1 max-w-sm">
                <div className="h-4 w-2/3 rounded-full cms-skeleton-shimmer" />
                <div className="h-3 w-1/2 rounded-full cms-skeleton-shimmer" />
              </div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <div className="h-7 w-8 rounded cms-skeleton-shimmer" />
              <div className="h-9 w-24 rounded-xl cms-skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>

      <div
        className={`rounded-2xl border border-primary/15 bg-soft-white/70 p-5 space-y-3 transition-opacity duration-300 ${
          stageStep >= 3 ? "opacity-100" : "opacity-25"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="h-3.5 w-36 rounded-full cms-skeleton-shimmer" />
          <div className="h-3.5 w-24 rounded-full cms-skeleton-shimmer" />
        </div>
        <div className="h-2 w-full rounded-full cms-skeleton-shimmer" />
      </div>
    </div>
  );
}
