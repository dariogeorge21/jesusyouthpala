"use client";

import { AnimatePresence } from "motion/react";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deletePrayerAction, upsertPrayerAction } from "@/app/(admin)/actions";
import {
  CmsFeedbackBanner,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import { PrayerCursorAura } from "@/components/admin/prayers/PrayerCursorAura";
import {
  PrayerEditorWorkspace,
  type PrayerSubmitPayload,
} from "@/components/admin/prayers/PrayerEditorWorkspace";
import { SavedPrayerCard } from "@/components/admin/prayers/SavedPrayerCard";
import {
  emitCrudParticles,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import {
  applyDeleteOrder,
  applyInsertOrder,
  applyMoveOrder,
} from "@/lib/cms/ordering";
import type { PrayerRecord } from "@/lib/cms/types";

export function PrayersManager({
  initialPrayers,
}: {
  initialPrayers: PrayerRecord[];
}) {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const editorHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const [editorMode, setEditorMode] = useState<"closed" | "create" | "edit">(
    "closed"
  );
  const [editingPrayer, setEditingPrayer] = useState<PrayerRecord | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [saving, setSaving] = useState(false);
  const [, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [retryAction, setRetryAction] = useState<(() => Promise<void>) | null>(
    null
  );

  // Undo deletion state
  const [undoItem, setUndoItem] = useState<PrayerRecord | null>(null);
  const [restoringUndo, setRestoringUndo] = useState(false);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const [optimisticPrayers, applyOptimisticPrayer] = useOptimistic(
    initialPrayers,
    (
      state: PrayerRecord[],
      action:
        | { type: "upsert"; prayer: PrayerRecord }
        | { type: "delete"; id: string }
    ) => {
      if (action.type === "delete") {
        return applyDeleteOrder(state, action.id);
      }
      const exists = state.some((p) => p.id === action.prayer.id);
      return exists
        ? applyMoveOrder(state, action.prayer, action.prayer.display_order)
        : applyInsertOrder(state, action.prayer, action.prayer.display_order);
    }
  );

  const nextOrder =
    optimisticPrayers.reduce(
      (max, p) => Math.max(max, p.display_order),
      0
    ) + 1;

  const scrollToEditor = () => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      editorHeadingRef.current?.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
      editorHeadingRef.current?.focus({ preventScroll: true });
    }, 60);
  };

  const openCreate = () => {
    setFeedback(null);
    setEditingPrayer(null);
    setEditorMode("create");
    scrollToEditor();
  };

  const openEdit = (p: PrayerRecord) => {
    setFeedback(null);
    setEditingPrayer(p);
    setEditorMode("edit");
    scrollToEditor();
  };

  const closeEditor = () => {
    setEditorMode("closed");
    setEditingPrayer(null);
  };

  const handleSavePrayer = async (
    payload: PrayerSubmitPayload,
    origin: ParticleOriginSnapshot | null
  ) => {
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    setRetryAction(null);
    const wasEditing = Boolean(payload.id);

    const optimisticRow: PrayerRecord = {
      id: payload.id ?? `opt-prayer-${payload.display_order}`,
      slug: payload.prayer_name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
      prayer_name: payload.prayer_name,
      display_order: payload.display_order,
      content_format: payload.content_format,
      prayer_content: payload.prayer_content,
      gdrive_url: payload.gdrive_url,
      excerpt: payload.excerpt,
      is_published: payload.is_published,
    };

    startTransition(async () => {
      applyOptimisticPrayer({ type: "upsert", prayer: optimisticRow });
      const res = await upsertPrayerAction(payload);
      setSaving(false);
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: res.error || "Unable to save. Please try again.",
        });
        setRetryAction(() => () => handleSavePrayer(payload, origin));
        return;
      }

      setFeedback({
        type: "ok",
        text: wasEditing
          ? "Changes updated successfully."
          : "Prayer saved successfully.",
      });
      emitCrudParticles(wasEditing ? "update" : "create", origin);
      closeEditor();
      router.refresh();
    });
  };

  const handleDeletePrayer = (
    prayer: PrayerRecord,
    origin: ParticleOriginSnapshot | null
  ) => {
    setFeedback(null);
    setRetryAction(null);

    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);

    startTransition(async () => {
      applyOptimisticPrayer({ type: "delete", id: prayer.id });
      const res = await deletePrayerAction(prayer.id);
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: res.error || "Unable to delete prayer. Please try again.",
        });
        setRetryAction(() => async () => handleDeletePrayer(prayer, origin));
        return;
      }

      if (editingPrayer?.id === prayer.id) {
        closeEditor();
      }

      setUndoItem(prayer);
      undoTimerRef.current = setTimeout(() => {
        setUndoItem(null);
      }, 9000);

      emitCrudParticles("delete", origin);
      router.refresh();
    });
  };

  const handleUndoDelete = async () => {
    if (!undoItem || restoringUndo) return;
    const itemToRestore = undoItem;
    setRestoringUndo(true);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);

    startTransition(async () => {
      applyOptimisticPrayer({ type: "upsert", prayer: itemToRestore });
      const res = await upsertPrayerAction({
        prayer_name: itemToRestore.prayer_name,
        slug: itemToRestore.slug,
        display_order: itemToRestore.display_order,
        content_format: itemToRestore.content_format,
        prayer_content: itemToRestore.prayer_content,
        gdrive_url: itemToRestore.gdrive_url,
        excerpt: itemToRestore.excerpt,
        is_published: itemToRestore.is_published,
      });
      setRestoringUndo(false);
      setUndoItem(null);

      if (!res.ok) {
        setFeedback({
          type: "err",
          text: res.error || "Could not restore the deleted prayer.",
        });
        return;
      }

      setFeedback({
        type: "ok",
        text: `Restored "${itemToRestore.prayer_name}".`,
      });
      router.refresh();
    });
  };

  return (
    <div ref={wrapperRef} className="relative space-y-6 sm:space-y-8 overflow-x-clip">
      <PrayerCursorAura containerRef={wrapperRef} />

      {/* 1. Page Header */}
      <header className="rounded-2xl border border-primary/15 bg-white/95 p-4 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <h1 className="font-display text-2xl sm:text-3xl text-on-surface">
                Prayers
              </h1>
              <span className="inline-flex items-center rounded-full bg-[#EFE7DD] px-2.5 py-0.5 font-label text-xs font-medium text-on-surface tabular-nums">
                {optimisticPrayers.length}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-on-surface-muted max-w-2xl">
              Write, format, and organize the prayers visitors can read in the
              Jesus Youth Pala Prayer Corner.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 md:shrink-0">
            <button
              type="button"
              onClick={() => setShowHelp((v) => !v)}
              aria-expanded={showHelp}
              className="cms-btn-press inline-flex min-h-11 sm:h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-primary/20 bg-white px-3.5 text-xs font-medium text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer"
            >
              <span aria-hidden="true" className="font-semibold">
                ?
              </span>
              <span>How it works</span>
            </button>

            {editorMode === "closed" && (
              <button
                type="button"
                onClick={openCreate}
                className="cms-btn-press inline-flex min-h-11 sm:h-10 flex-1 sm:flex-none items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-5 text-xs font-medium uppercase tracking-wider text-on-primary shadow-sm hover:bg-primary/90 cursor-pointer"
              >
                <span>+ Add a Prayer</span>
              </button>
            )}
          </div>
        </div>

        {/* Discreet Help Panel */}
        {showHelp && (
          <div className="mt-5 rounded-xl border border-primary/15 bg-[#FAF7F2] p-4 text-xs text-on-surface-muted grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <p className="font-semibold text-on-surface">1. Add a Prayer</p>
              <p className="mt-0.5">
                Click &ldquo;Add a Prayer&rdquo; and enter the prayer title.
              </p>
            </div>
            <div>
              <p className="font-semibold text-on-surface">2. Write &amp; Format</p>
              <p className="mt-0.5">
                Type normally and use the toolbar buttons for headings or bold
                responses.
              </p>
            </div>
            <div>
              <p className="font-semibold text-on-surface">3. Live Preview</p>
              <p className="mt-0.5">
                Check the preview pane to see how visitors will read it on the
                site.
              </p>
            </div>
            <div>
              <p className="font-semibold text-on-surface">
                4. Save or Hold-to-Delete
              </p>
              <p className="mt-0.5">
                Save in one click. To delete, press and hold the Delete button.
              </p>
            </div>
          </div>
        )}

        <div className="mt-4">
          <CmsFeedbackBanner
            feedback={feedback}
            onRetry={retryAction}
            onDismiss={() => setFeedback(null)}
          />
        </div>
      </header>

      {/* 2. Creation / Editing Workspace */}
      {editorMode !== "closed" && (
        <PrayerEditorWorkspace
          key={
            editorMode === "edit" && editingPrayer
              ? `edit-${editingPrayer.id}`
              : "create-new"
          }
          mode={editorMode}
          initialPrayer={editingPrayer}
          nextOrder={nextOrder}
          saving={saving}
          headingRef={editorHeadingRef}
          onCancel={closeEditor}
          onSubmit={handleSavePrayer}
        />
      )}

      {/* 3. Saved Prayers Listing */}
      <section aria-label="Saved Prayers" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="font-display text-xl text-on-surface">
              Saved Prayers ({optimisticPrayers.length})
            </h2>
            <p className="text-xs text-on-surface-muted">
              Ordered by display number. Select Edit to update or hold Delete to
              remove.
            </p>
          </div>
        </div>

        {optimisticPrayers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-primary/25 bg-white/85 p-12 text-center">
            <h3 className="font-display text-xl text-on-surface">
              No prayers added yet
            </h3>
            <p className="mt-1.5 text-sm text-on-surface-muted max-w-md mx-auto">
              Add your first prayer so community members can read and pray along
              in the Prayer Corner.
            </p>
            {editorMode === "closed" && (
              <button
                type="button"
                onClick={openCreate}
                className="cms-btn-press mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-xs font-medium uppercase tracking-wider text-on-primary hover:bg-primary/90 cursor-pointer"
              >
                + Add a Prayer
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {optimisticPrayers.map((prayer) => (
                <SavedPrayerCard
                  key={prayer.id}
                  prayer={prayer}
                  isEditing={
                    editorMode === "edit" && editingPrayer?.id === prayer.id
                  }
                  onEdit={openEdit}
                  onDelete={handleDeletePrayer}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Undo Deletion Toast */}
      {undoItem && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-5 sm:right-5 z-50 flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-[#28241F] px-4 py-3 text-xs text-white shadow-lg"
        >
          <span className="truncate">
            Deleted &ldquo;{undoItem.prayer_name}&rdquo;.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={restoringUndo}
              onClick={() => void handleUndoDelete()}
              className="rounded-lg bg-white/15 px-3 py-1.5 font-semibold uppercase tracking-wider text-amber-200 hover:bg-white/25 cursor-pointer disabled:opacity-50"
            >
              {restoringUndo ? "Restoring…" : "Undo"}
            </button>
            <button
              type="button"
              aria-label="Dismiss undo notification"
              onClick={() => setUndoItem(null)}
              className="text-white/65 hover:text-white cursor-pointer p-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
