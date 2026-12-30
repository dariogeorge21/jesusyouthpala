"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteGalleryItemAction,
  reorderGalleryItemAction,
  toggleGalleryItemPublishedAction,
  upsertGalleryItemAction,
} from "@/app/(admin)/actions";
import {
  CmsFeedbackBanner,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import {
  R2ImageUploader,
  type R2ImageUploaderHandle,
} from "@/components/admin/R2ImageUploader";
import { GalleryEntryCard } from "@/components/admin/gallery/GalleryEntryCard";
import {
  MagneticSaveButton,
  MediaTypePillSwitch,
  OriginTeamSelector,
  PublishImmediatelySwitch,
  type SaveButtonPhase,
} from "@/components/admin/gallery/GalleryMotionPrimitives";
import {
  extractInstagramShortcode,
  InstagramEmbedFrame,
  InstagramPreviewCard,
  isValidHttpUrl,
} from "@/components/admin/gallery/InstagramPreviewCard";
import {
  emitCrudParticles,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import {
  applyDeleteOrder,
  applyInsertOrder,
  applyMoveOrder,
} from "@/lib/cms/ordering";
import type {
  GalleryItemRecord,
  GalleryMediaType,
  TeamRecord,
} from "@/lib/cms/types";

export function GalleryManager({
  initialItems,
  allowedTeams,
  canManageImages = true,
  canManageVideos = true,
  isSuperAdmin = false,
}: {
  initialItems: GalleryItemRecord[];
  allowedTeams: Pick<TeamRecord, "id" | "name">[];
  canManageImages?: boolean;
  canManageVideos?: boolean;
  isSuperAdmin?: boolean;
}) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const uploaderRef = useRef<R2ImageUploaderHandle | null>(null);
  const mediaSelectorRef = useRef<HTMLDivElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  // Initially null — user must explicitly choose Photo or Video
  const [mediaType, setMediaType] = useState<GalleryMediaType | null>(null);
  const [title, setTitle] = useState("");
  const [capturedDate, setCapturedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [caption, setCaption] = useState("");
  const [altText, setAltText] = useState("");
  const [mediaAssetId, setMediaAssetId] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [externalFolderUrl, setExternalFolderUrl] = useState("");
  const [instagramVideoUrl, setInstagramVideoUrl] = useState("");
  // Initially "" (null) — never silently preselect General/All Teams
  const [teamChoice, setTeamChoice] = useState<string>("");
  // Initially false (OFF) so users don't accidentally publish unfinished content
  const [isPublished, setIsPublished] = useState(false);
  const [showAdditional, setShowAdditional] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [savePhase, setSavePhase] = useState<SaveButtonPhase>("idle");
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [retryAction, setRetryAction] = useState<(() => Promise<void>) | null>(
    null
  );

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [previewItem, setPreviewItem] = useState<GalleryItemRecord | null>(null);
  const [, startTransition] = useTransition();

  const [optimisticItems, applyOptimisticItem] = useOptimistic(
    initialItems,
    (
      state: GalleryItemRecord[],
      action:
        | { type: "upsert"; item: GalleryItemRecord }
        | { type: "reorder"; id: string; targetOrder: number }
        | { type: "toggle_published"; id: string; isPublished: boolean }
        | { type: "delete"; id: string }
    ) => {
      if (action.type === "delete") {
        return applyDeleteOrder(state, action.id);
      }
      if (action.type === "toggle_published") {
        return state.map((i) =>
          i.id === action.id ? { ...i, is_published: action.isPublished } : i
        );
      }
      if (action.type === "reorder") {
        const target = state.find((i) => i.id === action.id);
        if (!target) return state;
        return applyMoveOrder(state, target, action.targetOrder);
      }
      const exists = state.some((i) => i.id === action.item.id);
      return exists
        ? applyMoveOrder(state, action.item, action.item.display_order)
        : applyInsertOrder(state, action.item, action.item.display_order);
    }
  );

  const resetForm = () => {
    setEditingId(null);
    setMediaType(null);
    setTitle("");
    setCapturedDate(new Date().toISOString().slice(0, 10));
    setCaption("");
    setAltText("");
    setMediaAssetId(null);
    setPhotoUrl(null);
    setExternalFolderUrl("");
    setInstagramVideoUrl("");
    setTeamChoice("");
    setIsPublished(false);
    setShowAdditional(false);
    setFieldErrors({});
    uploaderRef.current?.clearStaged();
  };

  const startEdit = (item: GalleryItemRecord) => {
    setEditingId(item.id);
    setMediaType(item.media_type);
    setTitle(item.title);
    setCapturedDate(item.captured_date);
    setCaption(item.caption ?? "");
    setAltText(item.alt_text);
    setMediaAssetId(item.media_asset_id);
    setPhotoUrl(item.photo_url);
    setExternalFolderUrl(item.external_folder_url ?? "");
    setInstagramVideoUrl(item.instagram_video_url ?? "");
    setTeamChoice(item.team_id ? item.team_id : "__general__");
    setIsPublished(item.is_published);
    setShowAdditional(
      Boolean(item.alt_text || item.external_folder_url)
    );
    setFieldErrors({});
    setFeedback(null);
    mediaSelectorRef.current?.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
  };

  const validateForm = (): boolean => {
    const errs: Record<string, string> = {};
    if (title.trim().length < 2) {
      errs.title = "Enter a title (at least 2 characters).";
    }
    if (!capturedDate) {
      errs.capturedDate = "Select a date.";
    }
    if (mediaType === "photo") {
      const hasStaged = Boolean(uploaderRef.current?.hasStagedFile());
      if (!mediaAssetId && !hasStaged && !externalFolderUrl.trim()) {
        errs.photo = "Upload a photograph or provide an external album link.";
      }
      if (
        externalFolderUrl.trim() &&
        !isValidHttpUrl(externalFolderUrl.trim())
      ) {
        errs.externalFolderUrl = "Enter a valid URL starting with https://";
      }
    } else if (mediaType === "video") {
      if (!instagramVideoUrl.trim()) {
        errs.instagramVideoUrl = "Enter an Instagram Reel or Video URL.";
      } else if (!isValidHttpUrl(instagramVideoUrl.trim())) {
        errs.instagramVideoUrl = "Enter a valid URL starting with https://";
      }
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submitGalleryEntry = async () => {
    if (!mediaType || savePhase === "loading") return;
    if (!validateForm()) return;

    setSavePhase("loading");
    setFeedback(null);
    setRetryAction(null);
    const wasEditing = Boolean(editingId);

    let resolvedAssetId = mediaType === "photo" ? mediaAssetId : null;
    let resolvedPhotoUrl = mediaType === "photo" ? photoUrl : null;

    // Commit deferred photo upload only when submitting
    if (mediaType === "photo" && uploaderRef.current?.hasStagedFile()) {
      const uploaded = await uploaderRef.current.commitUpload(
        altText.trim() || title.trim()
      );
      if (!uploaded) {
        setSavePhase("error");
        setFeedback({
          type: "err",
          text: "Photo upload failed. Please retry or choose another photo.",
        });
        setTimeout(() => setSavePhase("idle"), 1500);
        return;
      }
      resolvedAssetId = uploaded.id;
      resolvedPhotoUrl = uploaded.public_url;
      setMediaAssetId(uploaded.id);
      setPhotoUrl(uploaded.public_url);
    }

    const resolvedTeamId =
      teamChoice && teamChoice !== "__general__" ? teamChoice : null;

    const editingItem = editingId
      ? optimisticItems.find((i) => i.id === editingId)
      : null;

    const payload = {
      id: editingId ?? undefined,
      media_type: mediaType,
      title: title.trim(),
      caption: caption.trim() || null,
      alt_text: altText.trim() || title.trim(),
      media_asset_id: resolvedAssetId,
      external_folder_url:
        mediaType === "photo" ? externalFolderUrl.trim() || null : null,
      instagram_video_url:
        mediaType === "video" ? instagramVideoUrl.trim() || null : null,
      team_id: resolvedTeamId,
      captured_date: capturedDate,
      ...(editingItem ? { display_order: editingItem.display_order } : {}),
      is_published: isPublished,
    };

    const nextPosition =
      editingItem?.display_order ?? optimisticItems.length + 1;

    const optimisticRow: GalleryItemRecord = {
      id: editingId ?? `opt-gal-${nextPosition}`,
      media_type: mediaType,
      title: payload.title,
      caption: payload.caption,
      alt_text: payload.alt_text,
      media_asset_id: resolvedAssetId,
      photo_url: resolvedPhotoUrl,
      external_folder_url: payload.external_folder_url,
      instagram_video_url: payload.instagram_video_url,
      team_id: resolvedTeamId,
      team_name:
        teamChoice === "__general__"
          ? "General / All Teams (Council)"
          : allowedTeams.find((t) => t.id === resolvedTeamId)?.name ?? null,
      captured_date: capturedDate,
      display_order: nextPosition,
      is_published: isPublished,
    };

    startTransition(async () => {
      applyOptimisticItem({ type: "upsert", item: optimisticRow });
      const res = await upsertGalleryItemAction(payload);
      if (!res.ok) {
        setSavePhase("error");
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => submitGalleryEntry());
        setTimeout(() => setSavePhase("idle"), 1600);
        return;
      }

      setSavePhase("success");
      setFeedback({
        type: "ok",
        text: wasEditing
          ? "Gallery entry updated."
          : isPublished
          ? "Gallery entry published."
          : "Gallery entry saved as draft.",
      });
      setTimeout(() => {
        setSavePhase("idle");
        resetForm();
      }, 650);
      router.refresh();
    });
  };

  const handleReorder = (id: string, targetOrder: number) => {
    if (reordering) return;
    const clamped = Math.max(1, Math.min(optimisticItems.length, targetOrder));
    const current = optimisticItems.find((i) => i.id === id);
    if (!current || current.display_order === clamped) return;

    setReordering(true);
    setFeedback(null);
    startTransition(async () => {
      applyOptimisticItem({ type: "reorder", id, targetOrder: clamped });
      const res = await reorderGalleryItemAction(id, clamped);
      setReordering(false);
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: res.error || "Unable to save new gallery order.",
        });
        router.refresh();
        return;
      }
      setFeedback({ type: "ok", text: "Gallery order updated." });
      router.refresh();
    });
  };

  const handleDropOnCard = (targetId: string) => {
    if (!draggingId || draggingId === targetId) {
      setDraggingId(null);
      return;
    }
    const targetItem = optimisticItems.find((i) => i.id === targetId);
    setDraggingId(null);
    if (!targetItem) return;
    handleReorder(draggingId, targetItem.display_order);
  };

  const handleTogglePublished = (item: GalleryItemRecord) => {
    const nextPublished = !item.is_published;
    setFeedback(null);
    startTransition(async () => {
      applyOptimisticItem({
        type: "toggle_published",
        id: item.id,
        isPublished: nextPublished,
      });
      const res = await toggleGalleryItemPublishedAction(item.id, nextPublished);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        router.refresh();
        return;
      }
      setFeedback({
        type: "ok",
        text: nextPublished
          ? `Published "${item.title}".`
          : `Moved "${item.title}" to drafts.`,
      });
      router.refresh();
    });
  };

  const handleDeleteGallery = (
    item: GalleryItemRecord,
    origin: ParticleOriginSnapshot | null
  ) => {
    setFeedback(null);
    setRetryAction(null);
    startTransition(async () => {
      applyOptimisticItem({ type: "delete", id: item.id });
      const res = await deleteGalleryItemAction(item.id, true);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => async () => handleDeleteGallery(item, origin));
        return;
      }
      if (editingId === item.id) resetForm();
      setFeedback({ type: "ok", text: `Deleted "${item.title}".` });
      emitCrudParticles("delete", origin);
      router.refresh();
    });
  };

  return (
    <div className="space-y-8 overflow-x-clip">
      {/* Compact Header & Progressive Creation Workflow */}
      <section
        ref={mediaSelectorRef}
        aria-label="Gallery Creation"
        className="rounded-2xl border border-primary/15 bg-white/95 p-3.5 sm:p-6 lg:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-primary/12 pb-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl text-on-surface">
              {editingId ? "Edit Gallery Entry" : "Gallery Management"}
            </h1>
            <p className="mt-1 text-sm text-on-surface-muted">
              Add photographs and videos to your gallery.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="cms-btn-press rounded-lg border border-primary/20 bg-white px-3.5 py-2 text-xs font-medium text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="mt-4">
          <CmsFeedbackBanner
            feedback={feedback}
            onRetry={retryAction}
            onDismiss={() => setFeedback(null)}
          />
        </div>

        {/* Step 1: Media Type Segmented Pill (initially null) */}
        <div className="mt-5 space-y-2">
          <span className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted">
            Select Media Type
          </span>
          <MediaTypePillSwitch
            value={mediaType}
            canManageImages={canManageImages}
            canManageVideos={canManageVideos}
            onChange={(next) => {
              setMediaType(next);
              setFieldErrors({});
            }}
          />
          {!mediaType && (
            <p className="text-xs text-on-surface-muted pt-1">
              Choose <strong>Photo</strong> or{" "}
              <strong>Video / Instagram Reel</strong> to begin.
            </p>
          )}
        </div>

        {/* Step 2: Progressive Form Revealed After Media Selection */}
        <AnimatePresence mode="wait">
          {mediaType && (
            <motion.form
              key={mediaType}
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={(e) => {
                e.preventDefault();
                void submitGalleryEntry();
              }}
              className="mt-7 space-y-6 border-t border-primary/12 pt-6"
            >
              {/* Media Upload / Link + Preview Area */}
              {mediaType === "photo" ? (
                <div className="space-y-2">
                  <span className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted">
                    Photograph Upload <span className="text-red-700">*</span>
                  </span>
                  <R2ImageUploader
                    ref={uploaderRef}
                    module="gallery"
                    deferred={true}
                    currentImageUrl={photoUrl}
                    altText={altText || title}
                    label="Upload Gallery Photo"
                    onUploaded={(asset) => {
                      setMediaAssetId(asset.id);
                      setPhotoUrl(asset.public_url);
                      setFieldErrors((p) => {
                        const c = { ...p };
                        delete c.photo;
                        return c;
                      });
                    }}
                    onClear={() => {
                      setMediaAssetId(null);
                      setPhotoUrl(null);
                    }}
                  />
                  {fieldErrors.photo && (
                    <p className="text-xs text-red-700">{fieldErrors.photo}</p>
                  )}
                </div>
              ) : (
                <InstagramPreviewCard
                  url={instagramVideoUrl}
                  error={fieldErrors.instagramVideoUrl}
                  onChangeUrl={(next) => {
                    setInstagramVideoUrl(next);
                    if (fieldErrors.instagramVideoUrl) {
                      setFieldErrors((p) => {
                        const c = { ...p };
                        delete c.instagramVideoUrl;
                        return c;
                      });
                    }
                  }}
                  onClearUrl={() => setInstagramVideoUrl("")}
                />
              )}

              {/* Media Details — Compact Required + Optional Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 min-w-0">
                  <label
                    htmlFor="gal-title"
                    className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                  >
                    Title <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="gal-title"
                    type="text"
                    maxLength={160}
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (fieldErrors.title) {
                        setFieldErrors((p) => {
                          const c = { ...p };
                          delete c.title;
                          return c;
                        });
                      }
                    }}
                    placeholder="e.g. Carol Night Highlights"
                    aria-invalid={Boolean(fieldErrors.title)}
                    className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                      fieldErrors.title
                        ? "border-red-700/70"
                        : "border-primary/25"
                    }`}
                  />
                  {fieldErrors.title && (
                    <p className="mt-1.5 text-xs text-red-700">
                      {fieldErrors.title}
                    </p>
                  )}
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="gal-date"
                    className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                  >
                    Date <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="gal-date"
                    type="date"
                    value={capturedDate}
                    onChange={(e) => setCapturedDate(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.capturedDate)}
                    className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                      fieldErrors.capturedDate
                        ? "border-red-700/70"
                        : "border-primary/25"
                    }`}
                  />
                  {fieldErrors.capturedDate && (
                    <p className="mt-1.5 text-xs text-red-700">
                      {fieldErrors.capturedDate}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="min-w-0">
                  <span className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5">
                    Team (Optional)
                  </span>
                  <OriginTeamSelector
                    value={teamChoice}
                    allowedTeams={allowedTeams}
                    isSuperAdmin={isSuperAdmin}
                    onChange={setTeamChoice}
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="gal-caption"
                    className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                  >
                    Caption / Description (Optional)
                  </label>
                  <input
                    id="gal-caption"
                    type="text"
                    maxLength={500}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Short description shown with the entry…"
                    className="w-full h-11 rounded-xl border border-primary/25 bg-white px-3.5 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>
              </div>

              {/* Collapsible Additional Details */}
              <div className="rounded-xl border border-primary/15 bg-[#FAF7F2]/55">
                <button
                  type="button"
                  onClick={() => setShowAdditional((v) => !v)}
                  aria-expanded={showAdditional}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-on-surface hover:bg-[#FAF7F2] rounded-xl cursor-pointer transition-colors"
                >
                  <span className="uppercase tracking-wider text-on-surface-muted">
                    Additional details
                  </span>
                  <span className="font-label text-[11px] uppercase text-primary">
                    {showAdditional ? "Hide −" : "Show +"}
                  </span>
                </button>

                {showAdditional && (
                  <div className="border-t border-primary/12 p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {mediaType === "photo" && (
                      <div className="min-w-0">
                        <label
                          htmlFor="gal-alt"
                          className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                        >
                          Photo Alt Text (Optional)
                        </label>
                        <input
                          id="gal-alt"
                          type="text"
                          maxLength={300}
                          value={altText}
                          onChange={(e) => setAltText(e.target.value)}
                          placeholder="Describe the photograph for accessibility"
                          className="w-full h-11 rounded-xl border border-primary/20 bg-white px-3.5 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                        />
                      </div>
                    )}

                    {mediaType === "photo" && (
                      <div className="min-w-0">
                        <label
                          htmlFor="gal-folder"
                          className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                        >
                          External Album / Google Drive Folder URL (Optional)
                        </label>
                        <input
                          id="gal-folder"
                          type="url"
                          value={externalFolderUrl}
                          onChange={(e) => setExternalFolderUrl(e.target.value)}
                          placeholder="https://drive.google.com/drive/folders/..."
                          className="w-full h-11 rounded-xl border border-primary/20 bg-white px-3.5 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                        />
                        {fieldErrors.externalFolderUrl && (
                          <p className="mt-1.5 text-xs text-red-700">
                            {fieldErrors.externalFolderUrl}
                          </p>
                        )}
                      </div>
                    )}

                    {mediaType === "video" && (
                      <p className="text-xs text-on-surface-muted md:col-span-2">
                        Videos appear in the public gallery ordered alongside
                        photographs. Drag cards below to adjust their position.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Publish Immediately Toggle */}
              <PublishImmediatelySwitch
                checked={isPublished}
                onChange={setIsPublished}
              />

              {/* Submit Bar */}
              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-primary/12 pt-5">
                <p className="text-xs text-on-surface-muted">
                  {editingId
                    ? "Changes will update the existing gallery entry."
                    : "New entries are placed at the end and can be reordered below."}
                </p>
                <MagneticSaveButton
                  phase={savePhase}
                  idleLabel={
                    editingId
                      ? "Update Entry"
                      : isPublished
                      ? "Publish Entry"
                      : "Save Draft"
                  }
                />
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </section>

      {/* Gallery Entries Listing */}
      <section aria-label="Gallery Entries" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="font-display text-xl text-on-surface">
              Gallery Items ({optimisticItems.length})
            </h2>
            <p className="text-xs text-on-surface-muted">
              Drag the handle or use ↑ / ↓ arrows to reorder entries on the
              public website.
            </p>
          </div>
        </div>

        {optimisticItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-primary/25 bg-white/85 p-10 sm:p-12 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F4ECE2] text-primary/75">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </div>
            <h3 className="mt-3 font-display text-lg text-on-surface">
              Your gallery is empty.
            </h3>
            <p className="mt-1 text-sm text-on-surface-muted max-w-md mx-auto">
              Uploaded photographs and Instagram videos will appear here for
              preview, reordering, and publishing.
            </p>
            <button
              type="button"
              onClick={() => {
                setMediaType(canManageImages ? "photo" : "video");
                mediaSelectorRef.current?.scrollIntoView({
                  behavior: prefersReduced ? "auto" : "smooth",
                  block: "start",
                });
              }}
              className="cms-btn-press mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-xs font-medium uppercase tracking-wider text-on-primary hover:bg-primary/90 cursor-pointer"
            >
              Add your first item
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {optimisticItems.map((item, idx) => (
                <GalleryEntryCard
                  key={item.id}
                  item={item}
                  index={idx}
                  total={optimisticItems.length}
                  isDragging={draggingId === item.id}
                  isReordering={reordering}
                  onDragStart={(id) => setDraggingId(id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDropOnCard}
                  onDragEnd={() => setDraggingId(null)}
                  onMove={handleReorder}
                  onPreview={setPreviewItem}
                  onEdit={startEdit}
                  onTogglePublished={handleTogglePublished}
                  onDelete={handleDeleteGallery}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Preview Lightbox Modal */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview: ${previewItem.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-primary/20 bg-white p-5 sm:p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-primary/12 pb-3">
              <div>
                <h3 className="font-display text-xl text-on-surface">
                  {previewItem.title}
                </h3>
                <p className="text-xs text-on-surface-muted mt-0.5">
                  {previewItem.captured_date}
                  {previewItem.team_name ? ` · ${previewItem.team_name}` : ""}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewItem(null)}
                className="rounded-lg border border-primary/20 px-2.5 py-1 text-xs text-on-surface-muted hover:bg-[#FAF7F2] cursor-pointer"
              >
                ✕
              </button>
            </div>

            {previewItem.media_type === "photo" && previewItem.photo_url ? (
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#FAF7F2]">
                <Image
                  src={previewItem.photo_url}
                  alt={previewItem.alt_text || previewItem.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 512px"
                  className="object-contain"
                />
              </div>
            ) : previewItem.media_type === "video" &&
              previewItem.instagram_video_url ? (
              (() => {
                const ig = extractInstagramShortcode(
                  previewItem.instagram_video_url
                );
                return ig ? (
                  <InstagramEmbedFrame
                    embedSrc={`https://www.instagram.com/${ig.kind}/${ig.shortcode}/embed/`}
                    kind={ig.kind}
                    title={previewItem.title}
                  />
                ) : (
                  <a
                    href={previewItem.instagram_video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-medium text-on-primary"
                  >
                    Open Video Link ↗
                  </a>
                );
              })()
            ) : previewItem.external_folder_url ? (
              <a
                href={previewItem.external_folder_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-medium text-on-primary"
              >
                Open External Album ↗
              </a>
            ) : null}

            {previewItem.caption && (
              <p className="text-sm text-on-surface-muted">
                {previewItem.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
