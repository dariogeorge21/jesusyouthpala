"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Win10Spinner } from "@/components/admin/CmsLoadingIndicator";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

export const TIER_LABELS: Record<string, string> = {
  leader: "Leader",
  coordinator: "Coordinator",
  assistant_coordinator: "Asst Coordinator",
  core_team_coordinator: "Core Team Coordinator",
  core_team_asst_coordinator: "Core Team Asst Coordinator",
  core_member: "Core Team Member",
  responsible: "Responsible",
  elder: "Elder",
  chaplain: "Chaplain",
  animator: "Animator",
  member: "Member",
};

export const TIER_BADGE_STYLES: Record<string, string> = {
  leader: "bg-[#704B35] text-white border-[#704B35]",
  coordinator: "bg-[#F3E9E0] text-[#704B35] border-[#DFCBB8]",
  assistant_coordinator: "bg-[#F7F1EB] text-[#7A543B] border-[#E9E0D7]",
  core_team_coordinator: "bg-[#EDE2D6] text-[#5E3E2B] border-[#DFCBB8]",
  core_team_asst_coordinator: "bg-[#F5ECE2] text-[#6F4E37] border-[#E9E0D7]",
  core_member: "bg-[#F6F2ED] text-[#5C4B3E] border-[#E9E0D7]",
  responsible: "bg-[#EFE6DC] text-[#5B3D29] border-[#DEC8B4]",
  elder: "bg-[#EFE8DF] text-[#5D4432] border-[#DECBB8]",
  chaplain: "bg-[#EAE3DA] text-[#4E3829] border-[#D5C3B0]",
  animator: "bg-[#F4ECE3] text-[#6B4B36] border-[#E4D2C1]",
  member: "bg-white text-[#5C544D] border-[#E9E0D7]",
};

/**
 * Right-side slide-over drawer (480–540px desktop, full-screen mobile) for Create/Edit flows.
 */
export function SlideOverDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  widthClass = "sm:max-w-[520px]",
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  widthClass?: string;
}) {
  const { prefersReducedMotion } = useMotionPrefs();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#28241F]/35 backdrop-blur-[1px]"
          />

          <motion.div
            initial={prefersReducedMotion ? false : { x: "100%" }}
            animate={{ x: 0 }}
            exit={prefersReducedMotion ? undefined : { x: "100%" }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 420, damping: 38 }
            }
            className={`relative z-10 flex h-full w-full ${widthClass} flex-col bg-white border-l border-[#E9E0D7] shadow-2xl`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E9E0D7] px-6 py-4 bg-[#FAF8F5]">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold tracking-tight text-[#28241F] truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[#6E655D] truncate">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="rounded-lg border border-[#E9E0D7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5C544D] hover:bg-[#F6F2ED] hover:text-[#28241F] cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

            {footer && (
              <div className="border-t border-[#E9E0D7] bg-[#FAF8F5] px-6 py-3.5 flex items-center justify-end gap-2.5">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * Accessible confirmation AlertDialog for destructive Group/Member deletions.
 */
export function ConfirmDeleteDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  pending = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}) {
  const { prefersReducedMotion } = useMotionPrefs();

  useEffect(() => {
    if (!open || pending) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, pending, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            onClick={() => {
              if (!pending) onCancel();
            }}
            className="fixed inset-0 bg-[#28241F]/40 backdrop-blur-[1px]"
          />

          <motion.div
            initial={
              prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 6 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97, y: 4 }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            className="relative z-10 w-full max-w-md rounded-xl border border-[#E9E0D7] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-[#28241F]">{title}</h3>
              <p className="text-sm text-[#6E655D] leading-relaxed">
                {description}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={pending}
                onClick={onCancel}
                className="rounded-lg border border-[#E9E0D7] bg-white px-4 py-2 text-sm font-medium text-[#28241F] hover:bg-[#F6F2ED] cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => void onConfirm()}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 cursor-pointer disabled:opacity-65"
              >
                {pending && (
                  <Win10Spinner size="sm" className="text-white" label="Deleting" />
                )}
                <span>{pending ? "Deleting…" : confirmLabel}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * Compact three-dot contextual action menu rendered in a viewport-safe portal
 * so table `overflow` containers never clip it.
 */
export function RowActionsMenu({
  ariaLabel,
  items,
}: {
  ariaLabel: string;
  items: {
    label: string;
    onClick: () => void;
    tone?: "default" | "danger";
  }[];
}) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    openUpward: boolean;
  }>({ top: 0, left: 0, openUpward: false });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const toggleMenu = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const menuWidth = 164;
      const estimatedHeight = items.length * 34 + 12;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward =
        spaceBelow < estimatedHeight + 16 && rect.top > estimatedHeight + 16;
      const left = Math.max(
        8,
        Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)
      );
      const top = openUpward
        ? rect.top - estimatedHeight - 4
        : rect.bottom + 4;
      setCoords({ top, left, openUpward });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleScrollOrResize = () => setOpen(false);

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={toggleMenu}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#6E655D] hover:border-[#E9E0D7] hover:bg-[#F6F2ED] hover:text-[#28241F] cursor-pointer transition-colors"
      >
        <svg
          className="h-4 w-4"
          viewBox="0 0 16 16"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="8" cy="3" r="1.4" />
          <circle cx="8" cy="8" r="1.4" />
          <circle cx="8" cy="13" r="1.4" />
        </svg>
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                role="menu"
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, scale: 0.96, y: coords.openUpward ? 4 : -4 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={
                  prefersReducedMotion
                    ? undefined
                    : { opacity: 0, scale: 0.96, y: coords.openUpward ? 4 : -4 }
                }
                transition={{ duration: prefersReducedMotion ? 0 : 0.14 }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                }}
                className="z-[70] w-[164px] rounded-xl border border-[#E9E0D7] bg-white p-1 shadow-xl"
              >
                {items.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpen(false);
                      item.onClick();
                    }}
                    className={`w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium cursor-pointer transition-colors ${
                      item.tone === "danger"
                        ? "text-red-700 hover:bg-red-50"
                        : "text-[#28241F] hover:bg-[#F6F2ED]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
