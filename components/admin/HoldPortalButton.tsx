"use client";

import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";
import { dispatchCmsRouteLoading, Win10Spinner } from "./CmsLoadingIndicator";

export function HoldPortalButton({
  index,
  name,
  href,
  loading = false,
  onConfirmed,
}: {
  index: number;
  name: string;
  href: string;
  loading?: boolean;
  onConfirmed?: (href: string) => void;
}) {
  const router = useRouter();
  const { prefersReducedMotion } = useMotionPrefs();
  const [holding, setHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [confirmed, setConfirmed] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const holdDurationMs = prefersReducedMotion ? 220 : 720;
  const isBusy = confirmed || loading;

  const stopHold = (reset = true) => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    if (reset && !confirmed) {
      setHoldProgress(0);
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!loading && confirmed) {
      const id = window.requestAnimationFrame(() => {
        setConfirmed(false);
        setHoldProgress(0);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [loading, confirmed]);

  const startHold = () => {
    if (isBusy || rafRef.current !== null) return;
    setHolding(true);
    setHoldProgress(0);
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(100, Math.round((elapsed / holdDurationMs) * 100));
      setHoldProgress(pct);

      if (elapsed >= holdDurationMs) {
        rafRef.current = null;
        setHolding(false);
        setConfirmed(true);
        setHoldProgress(100);
        dispatchCmsRouteLoading(href);
        onConfirmed?.(href);
        router.push(href);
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
      if (!confirmed) {
        stopHold(true);
      }
    }
  };

  return (
    <div className="group flex flex-col">
      <motion.button
        type="button"
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          startHold();
        }}
        onPointerUp={() => {
          if (!confirmed) stopHold(true);
        }}
        onPointerLeave={() => {
          if (holding && !confirmed) stopHold(true);
        }}
        onPointerCancel={() => {
          if (!confirmed) stopHold(true);
        }}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onBlur={() => {
          if (holding && !confirmed) stopHold(true);
        }}
        disabled={isBusy}
        aria-label={`Hold to open ${name} portal`}
        aria-busy={isBusy || undefined}
        animate={
          prefersReducedMotion
            ? undefined
            : holding
              ? { scale: 0.975, y: 2 }
              : { scale: 1, y: 0 }
        }
        transition={{ type: "spring", stiffness: 460, damping: 30 }}
        className={`relative w-full min-h-[116px] rounded-2xl border border-primary/25 p-5 sm:p-6 text-left overflow-hidden select-none cursor-pointer transition-colors ${
          holding
            ? "cms-reflected-btn cms-reflected-btn-active border-primary/50"
            : isBusy
              ? "cms-reflected-btn cms-btn-shimmer border-primary"
              : "cms-reflected-btn hover:border-primary/45"
        }`}
      >
        {/* Top glossy diagonal specular reflection */}
        <span
          aria-hidden="true"
          className="cms-reflected-btn-sheen pointer-events-none absolute -top-1/2 -left-1/4 w-[140%] h-[120%] opacity-60 group-hover:opacity-90 transition-opacity duration-300 rotate-[-8deg]"
        />

        {/* Hold-to-confirm illuminated progress wash */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 bg-primary/14 transition-[width] duration-75"
          style={{ width: `${holdProgress}%` }}
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-primary/20 bg-soft-white/80 font-meta text-xs text-on-surface-muted tabular-nums shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <div className="font-display text-xl sm:text-[22px] leading-tight text-on-surface truncate">
                {name}
              </div>
              <div className="mt-1 font-meta text-xs text-on-surface-muted truncate">
                Switch to {name.toLowerCase()}
              </div>
            </div>
          </div>

          <div className="shrink-0 flex flex-col items-end gap-1.5">
            {isBusy ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-3.5 py-1.5 font-label text-[11px] uppercase">
                <Win10Spinner
                  size="sm"
                  className="text-on-primary"
                  label={`Opening ${name}`}
                />
                <span>Opening…</span>
              </span>
            ) : holding ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary px-3.5 py-1.5 font-label text-[11px] uppercase tabular-nums">
                Confirming · {holdProgress}%
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-soft-white/85 px-3.5 py-1.5 font-label text-[11px] uppercase text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-colors">
                Hold to Open
              </span>
            )}

            <span className="font-meta text-[10px] text-on-surface-muted">
              {isBusy
                ? "Loading portal"
                : holding
                  ? "Keep holding…"
                  : "Press & hold"}
            </span>
          </div>
        </div>

        {/* Bottom hold progress bar track */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-primary/10"
        >
          <span
            className="block h-full bg-primary transition-[width] duration-75"
            style={{ width: `${holdProgress}%` }}
          />
        </span>
      </motion.button>

      {/* Subtle mirrored surface reflection directly beneath the button */}
      <div
        aria-hidden="true"
        className="cms-reflected-btn-reflection mx-3 h-4 rounded-b-2xl border-x border-b border-primary/10 pointer-events-none flex items-start justify-between px-5 pt-1 opacity-75 group-hover:opacity-95 transition-opacity"
      >
        <span className="font-display text-xs text-primary/25 transform -scale-y-100 select-none truncate">
          {name}
        </span>
        <span className="font-label text-[9px] uppercase text-primary/25 transform -scale-y-100 select-none">
          Switch to {name.toLowerCase()}
        </span>
      </div>
    </div>
  );
}
