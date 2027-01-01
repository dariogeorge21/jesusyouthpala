"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { getGoogleDriveLinks } from "@/lib/prayers/helpers";
import { MOTION_DURATIONS, MOTION_EASINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface DrivePreviewModalProps {
  title: string;
  gdriveUrl: string | null;
  onClose: () => void;
}

export function DrivePreviewModal({
  title,
  gdriveUrl,
  onClose,
}: DrivePreviewModalProps) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!gdriveUrl) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const frame = window.requestAnimationFrame(() => setIframeLoaded(false));

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [gdriveUrl, onClose]);

  const links = gdriveUrl ? getGoogleDriveLinks(gdriveUrl) : null;

  return (
    <AnimatePresence>
      {gdriveUrl && links && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-preview-title"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATIONS.fast }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-on-secondary/45 backdrop-blur-md p-4 sm:p-6"
        >
          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, scale: 0.96, y: 14 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, scale: 0.97, y: 10 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.32,
              ease: MOTION_EASINGS.reveal,
            }}
            className="cms-exode-liquid-modal relative w-full max-w-4xl h-[84vh] rounded-deck border border-white/75 overflow-hidden flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="relative z-10 px-5 sm:px-7 py-4 border-b border-primary/20 flex flex-wrap items-center justify-between gap-3 bg-warm-off-white/75 backdrop-blur-md">
              <div className="min-w-0">
                <span className="font-label text-label-xs uppercase text-on-surface-muted block">
                  GOOGLE DRIVE PREVIEW
                </span>
                <h3
                  id="drive-preview-title"
                  className="font-display text-xl text-on-surface truncate"
                >
                  {title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={links.viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cms-btn-press prayer-shine inline-flex items-center gap-1.5 rounded-xl border border-primary/25 bg-soft-white/90 px-3.5 py-2 font-label text-[11px] uppercase text-on-surface hover:bg-warm-sand group"
                >
                  <span>Open</span>
                  <span
                    aria-hidden="true"
                    className="inline-block transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  >
                    ↗
                  </span>
                </a>
                {links.downloadUrl && (
                  <a
                    href={links.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cms-btn-press prayer-shine inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 font-label text-[11px] uppercase text-on-primary hover:bg-on-secondary"
                  >
                    <span>Download</span>
                    <span aria-hidden="true">↓</span>
                  </a>
                )}
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close Google Drive preview"
                  className="cms-btn-press w-10 h-10 rounded-full border border-primary/30 bg-soft-white/80 flex items-center justify-center text-lg leading-none text-on-surface hover:bg-primary hover:text-on-primary cursor-pointer"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Preview Frame */}
            <div className="relative z-10 flex-1 bg-warm-sand/40 overflow-hidden">
              {links.previewUrl ? (
                <>
                  {!iframeLoaded && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 p-6 sm:p-10 flex flex-col gap-4"
                    >
                      <div className="h-8 w-1/3 rounded-full cms-skeleton-shimmer" />
                      <div className="flex-1 rounded-2xl cms-skeleton-shimmer" />
                    </div>
                  )}
                  <iframe
                    src={links.previewUrl}
                    title={`Preview: ${title}`}
                    onLoad={() => setIframeLoaded(true)}
                    sandbox="allow-scripts allow-same-origin allow-popups"
                    className={`w-full h-full border-0 transition-opacity duration-300 ${
                      iframeLoaded ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </>
              ) : (
                <div className="h-full flex flex-col items-center justify-center px-6 text-center gap-4">
                  <p className="font-display text-2xl text-on-surface">
                    Direct preview is unavailable for this link.
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                    You can open the document directly in Google Drive to read
                    or download it.
                  </p>
                  <a
                    href={links.viewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cms-btn-press rounded-xl bg-primary text-on-primary px-5 py-2.5 font-label text-label-xs uppercase inline-flex items-center gap-2 hover:bg-on-secondary"
                  >
                    <span>Open in Google Drive</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              )}
            </div>

            {/* Subtle footer note */}
            <div className="relative z-10 px-5 sm:px-7 py-2.5 border-t border-primary/15 bg-warm-off-white/75 text-xs text-on-surface-muted flex items-center justify-between gap-3">
              <span>
                If Google Drive restricts embedding, use Open ↗ above.
              </span>
              <span className="hidden sm:inline font-label text-[10px] uppercase tracking-wider">
                ESC TO CLOSE
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
