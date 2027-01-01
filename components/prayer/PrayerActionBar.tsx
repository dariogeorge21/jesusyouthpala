"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import {
  emitCrudParticles,
  snapshotElementCenter,
} from "@/components/ui/CrudParticles";
import type { PrayerRecord } from "@/lib/cms/types";
import {
  downloadTextFile,
  getGoogleDriveLinks,
  prayerToPlainText,
} from "@/lib/prayers/helpers";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface PrayerActionBarProps {
  prayer: PrayerRecord;
  onOpenDrivePreview: (url: string, title: string) => void;
  onNotify: (msg: string) => void;
}

export function PrayerActionBar({
  prayer,
  onOpenDrivePreview,
  onNotify,
}: PrayerActionBarProps) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [shared, setShared] = useState(false);
  const [hoveredTip, setHoveredTip] = useState<string | null>(null);

  const driveLinks = prayer.gdrive_url
    ? getGoogleDriveLinks(prayer.gdrive_url)
    : null;

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const origin = snapshotElementCenter(e.currentTarget);
    const plain = prayerToPlainText(prayer);
    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      emitCrudParticles("create", origin);
      onNotify(`Copied “${prayer.prayer_name}”`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify("Could not copy automatically.");
    }
  };

  const handleDownloadTxt = (e: React.MouseEvent<HTMLButtonElement>) => {
    const origin = snapshotElementCenter(e.currentTarget);
    const plain = prayerToPlainText(prayer);
    downloadTextFile(prayer.slug, plain);
    setDownloaded(true);
    emitCrudParticles("update", origin);
    onNotify(`Downloaded ${prayer.slug}.txt`);
    window.setTimeout(() => setDownloaded(false), 1800);
  };

  const handleShare = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const origin = snapshotElementCenter(e.currentTarget);
    const url = new URL(window.location.href);
    url.searchParams.set("prayer", prayer.slug);
    const shareUrl = url.toString();

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${prayer.prayer_name} — Jesus Youth Pala`,
          text: prayer.excerpt,
          url: shareUrl,
        });
        return;
      } catch {
        // User dismissed native share; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShared(true);
      emitCrudParticles("update", origin);
      onNotify("Prayer link copied.");
      window.setTimeout(() => setShared(false), 1800);
    } catch {
      onNotify("Could not copy share link.");
    }
  };

  return (
    <div className="relative flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-primary/15">
      {/* Primary Action Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Copy Text */}
        <div
          className="relative"
          onMouseEnter={() => setHoveredTip("copy")}
          onMouseLeave={() => setHoveredTip(null)}
        >
          <button
            type="button"
            onClick={handleCopy}
            className={`cms-btn-press prayer-shine inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-label text-[11px] uppercase cursor-pointer ${
              copied
                ? "border-emerald-700/35 bg-emerald-50 text-emerald-800"
                : "border-primary/25 bg-soft-white/90 text-on-surface hover:bg-warm-sand"
            }`}
          >
            {copied ? (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
              </svg>
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <ActionTooltip
            visible={hoveredTip === "copy" && !prefersReducedMotion}
            label="Copy plain text"
          />
        </div>

        {/* Download .txt */}
        <div
          className="relative"
          onMouseEnter={() => setHoveredTip("txt")}
          onMouseLeave={() => setHoveredTip(null)}
        >
          <button
            type="button"
            onClick={handleDownloadTxt}
            className={`cms-btn-press prayer-shine inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-label text-[11px] uppercase cursor-pointer ${
              downloaded
                ? "border-primary bg-primary text-on-primary"
                : "border-primary/25 bg-soft-white/90 text-on-surface hover:bg-warm-sand"
            }`}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>{downloaded ? "Saved .txt" : ".txt"}</span>
          </button>
          <ActionTooltip
            visible={hoveredTip === "txt" && !prefersReducedMotion}
            label="Download as text file"
          />
        </div>

        {/* Google Drive Preview / View / Download */}
        {driveLinks && (
          <>
            <button
              type="button"
              onClick={() =>
                onOpenDrivePreview(prayer.gdrive_url as string, prayer.prayer_name)
              }
              className="cms-btn-press prayer-shine inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 font-label text-[11px] uppercase text-on-primary hover:bg-on-secondary cursor-pointer"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>Preview</span>
            </button>

            <a
              href={driveLinks.viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cms-btn-press inline-flex items-center gap-1 rounded-xl border border-primary/25 bg-soft-white/80 px-3 py-2 font-label text-[11px] uppercase text-on-surface hover:bg-warm-sand group"
            >
              <span>Drive</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              >
                ↗
              </span>
            </a>
          </>
        )}
      </div>

      {/* Share Link */}
      <div
        className="relative"
        onMouseEnter={() => setHoveredTip("share")}
        onMouseLeave={() => setHoveredTip(null)}
      >
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share prayer link"
          className={`cms-btn-press prayer-shine inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-label text-[11px] uppercase cursor-pointer ${
            shared
              ? "border-emerald-700/35 bg-emerald-50 text-emerald-800"
              : "border-primary/25 bg-soft-white/90 text-on-surface hover:bg-warm-sand"
          }`}
        >
          {shared ? (
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
          )}
          <span>{shared ? "Copied" : "Share"}</span>
        </button>
        <ActionTooltip
          visible={hoveredTip === "share" && !prefersReducedMotion}
          label="Copy prayer link"
        />
      </div>
    </div>
  );
}

function ActionTooltip({
  visible,
  label,
}: {
  visible: boolean;
  label: string;
}) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.span
          initial={{ opacity: 0, y: 4, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 3, scale: 0.96 }}
          transition={{ duration: 0.14 }}
          className="pointer-events-none hidden sm:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-[#3E2A1C] text-warm-off-white text-[10px] font-label uppercase tracking-wider whitespace-nowrap shadow-lg z-30"
        >
          {label}
        </motion.span>
      )}
    </AnimatePresence>
  );
}
