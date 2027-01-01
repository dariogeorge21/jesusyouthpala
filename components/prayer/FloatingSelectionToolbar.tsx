"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type RefObject } from "react";
import { emitCrudParticles } from "@/components/ui/CrudParticles";
import { MOTION_EASINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface ToolbarState {
  text: string;
  prayerTitle: string;
  x: number;
  y: number;
}

export function FloatingSelectionToolbar({
  containerRef,
  onCopied,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  onCopied?: (label: string) => void;
}) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [toolbar, setToolbar] = useState<ToolbarState | null>(null);
  const [justCopied, setJustCopied] = useState(false);

  useEffect(() => {
    const updateSelection = () => {
      const container = containerRef.current;
      const sel = window.getSelection();
      if (!container || !sel || sel.isCollapsed || sel.rangeCount === 0) {
        setToolbar(null);
        setJustCopied(false);
        return;
      }

      const text = sel.toString().trim();
      if (text.length < 3) {
        setToolbar(null);
        return;
      }

      const range = sel.getRangeAt(0);
      const common = range.commonAncestorContainer;
      if (!container.contains(common)) {
        setToolbar(null);
        return;
      }

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setToolbar(null);
        return;
      }

      const el =
        common.nodeType === Node.ELEMENT_NODE
          ? (common as HTMLElement)
          : common.parentElement;
      const prayerCard = el?.closest<HTMLElement>("[data-prayer-title]");
      const prayerTitle =
        prayerCard?.getAttribute("data-prayer-title") || "Prayer";

      const clampedX = Math.max(
        112,
        Math.min(window.innerWidth - 112, rect.left + rect.width / 2)
      );
      const y = Math.max(18, rect.top - 14);

      setToolbar({ text, prayerTitle, x: clampedX, y });
    };

    const handleScroll = () => {
      setToolbar(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setToolbar(null);
      }
    };

    document.addEventListener("selectionchange", updateSelection);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("selectionchange", updateSelection);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [containerRef]);

  const copyText = async (payload: string, label: string) => {
    if (!toolbar) return;
    try {
      await navigator.clipboard.writeText(payload);
      setJustCopied(true);
      emitCrudParticles("create", { x: toolbar.x, y: toolbar.y });
      onCopied?.(label);
      window.setTimeout(() => {
        setJustCopied(false);
        setToolbar(null);
      }, 650);
    } catch {
      setToolbar(null);
    }
  };

  return (
    <AnimatePresence>
      {toolbar && (
        <motion.div
          role="toolbar"
          aria-label="Selected prayer text actions"
          style={{ left: toolbar.x, top: toolbar.y }}
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 8, scale: 0.94 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 6, scale: 0.95 }
          }
          transition={{ duration: 0.18, ease: MOTION_EASINGS.reveal }}
          onMouseDown={(e) => e.preventDefault()}
          className="fixed z-[60] -translate-x-1/2 -translate-y-full rounded-full bg-[#3E2A1C] text-warm-off-white border border-white/15 px-1.5 py-1 shadow-xl flex items-center gap-0.5"
        >
          <button
            type="button"
            onClick={() => copyText(toolbar.text, "Copied highlighted text.")}
            className="cms-btn-press rounded-full px-3 py-1.5 font-label text-[10px] uppercase tracking-wider hover:bg-white/12 cursor-pointer whitespace-nowrap"
          >
            {justCopied ? "Copied ✓" : "Copy"}
          </button>
          <span aria-hidden="true" className="w-px h-4 bg-white/20" />
          <button
            type="button"
            onClick={() =>
              copyText(
                `“${toolbar.text}”\n— ${toolbar.prayerTitle}, Jesus Youth Pala`,
                "Copied quote with citation."
              )
            }
            className="cms-btn-press rounded-full px-3 py-1.5 font-label text-[10px] uppercase tracking-wider hover:bg-white/12 cursor-pointer whitespace-nowrap"
          >
            Quote
          </button>
          <span aria-hidden="true" className="w-px h-4 bg-white/20" />
          <button
            type="button"
            aria-label="Clear selection"
            onClick={() => {
              window.getSelection()?.removeAllRanges();
              setToolbar(null);
            }}
            className="cms-btn-press rounded-full w-7 h-7 flex items-center justify-center text-xs hover:bg-white/15 cursor-pointer"
          >
            ×
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
