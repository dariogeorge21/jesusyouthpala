"use client";

import Link from "next/link";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useRef, useState } from "react";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";
import { Win10Spinner } from "./CmsLoadingIndicator";

export function MagneticManageButton({
  href,
  label = "Manage ↗",
  variant = "primary",
  loading = false,
  onNavigate,
}: {
  href: string;
  label?: string;
  variant?: "primary" | "ghost";
  loading?: boolean;
  onNavigate?: (href: string) => void;
}) {
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();
  const ref = useRef<HTMLDivElement>(null);
  const [pressed, setPressed] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 22, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 320, damping: 22, mass: 0.5 });

  const disableMagnet = prefersReducedMotion || isTouchDevice;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disableMagnet || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(relX * 10);
    rawY.set(relY * 7);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    setPressed(false);
  };

  const baseClass =
    variant === "primary"
      ? "rounded-xl border border-primary/25 bg-soft-white px-4 py-2 font-label text-label-xs uppercase text-on-surface shadow-[0_2px_0_0_rgba(111,78,55,0.22)] hover:bg-primary hover:text-on-primary hover:border-primary"
      : "rounded-lg border border-primary/20 bg-soft-white/90 px-3 py-1.5 font-label text-[11px] uppercase text-primary shadow-[0_2px_0_0_rgba(111,78,55,0.16)] hover:bg-primary hover:text-on-primary hover:border-primary";

  return (
    <motion.div
      ref={ref}
      style={disableMagnet ? undefined : { x, y }}
      whileTap={
        prefersReducedMotion
          ? undefined
          : {
              scale: 0.94,
              y: 2,
              transition: { type: "spring", stiffness: 520, damping: 28 },
            }
      }
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      className="inline-block shrink-0"
    >
      <Link
        href={href}
        onClick={() => onNavigate?.(href)}
        aria-busy={loading || undefined}
        className={`inline-flex items-center gap-2 transition-[background-color,color,border-color,box-shadow] duration-150 select-none ${baseClass} ${
          pressed ? "!shadow-none translate-y-[1px]" : ""
        } ${loading ? "cms-btn-shimmer" : ""}`}
      >
        {loading && (
          <Win10Spinner
            size="sm"
            className="text-current"
            label={`Opening ${label}`}
          />
        )}
        <span>{loading ? "Opening…" : label}</span>
      </Link>
    </motion.div>
  );
}
