"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import {
  cleanupOrphanedMediaAction,
  deleteMaterialAction,
  upsertMaterialAction,
} from "@/app/(admin)/actions";
import {
  CmsActionButton,
  CmsFeedbackBanner,
  HoldConfirmButton,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import { PrayerContentRenderer } from "@/components/prayer/PrayerContentRenderer";
import {
  emitCrudParticles,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import { SquashToggleTrack } from "@/components/ui/SquashToggle";
import {
  applyDeleteOrder,
  applyInsertOrder,
  applyMoveOrder,
} from "@/lib/cms/ordering";
import type { MaterialContentFormat, MaterialRecord } from "@/lib/cms/types";
import { UPLOAD_VALIDATION_RULES } from "@/lib/cms/validation";
import { ALLOWED_MATERIAL_MIME_TYPES } from "@/lib/r2/config";

const FORMAT_OPTIONS: {
  id: MaterialContentFormat;
  label: string;
  hint: string;
}[] = [
  { id: "markdown", label: "Rich Text", hint: "Formatted guide or article" },
  { id: "plain_text", label: "Plain Text", hint: "Simple text resource" },
  { id: "file_upload", label: "Upload File", hint: "Image or PDF document" },
  { id: "gdrive_link", label: "Drive Link", hint: "External Google Drive" },
];

export function MaterialsManager({
  initialMaterials,
}: {
  initialMaterials: MaterialRecord[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [editorMode, setEditorMode] = useState<"closed" | "create" | "edit">(
    "closed"
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [displayOrder, setDisplayOrder] = useState(
    initialMaterials.length + 1
  );
  const [contentFormat, setContentFormat] =
    useState<MaterialContentFormat>("markdown");
  const [content, setContent] = useState("");
  const [gdriveUrl, setGdriveUrl] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [isPublished, setIsPublished] = useState(true);

  // R2 upload state (supports Image + PDF)
  const [fileAssetId, setFileAssetId] = useState<string | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileMimeType, setFileMimeType] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadedUnusedAssetId, setUploadedUnusedAssetId] = useState<
    string | null
  >(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [saving, setSaving] = useState(false);
  const [, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);

  const [optimisticMaterials, applyOptimisticMaterial] = useOptimistic(
    initialMaterials,
    (
      state: MaterialRecord[],
      action:
        | { type: "upsert"; item: MaterialRecord }
        | { type: "delete"; id: string }
    ) => {
      if (action.type === "delete") {
        return applyDeleteOrder(state, action.id);
      }
      const exists = state.some((m) => m.id === action.item.id);
      return exists
        ? applyMoveOrder(state, action.item, action.item.display_order)
        : applyInsertOrder(state, action.item, action.item.display_order);
    }
  );

  const resetForm = async (cleanupUnused = false) => {
    if (cleanupUnused && uploadedUnusedAssetId) {
      await cleanupOrphanedMediaAction(uploadedUnusedAssetId).catch(() => {});
    }
    setEditingId(null);
    setTitle("");
    setDisplayOrder(optimisticMaterials.length + 1);
    setContentFormat("markdown");
    setContent("");
    setGdriveUrl("");
    setExcerpt("");
    setIsPublished(true);
    setFileAssetId(null);
    setFileUrl(null);
    setFileMimeType(null);
    setFileName(null);
    setUploadedUnusedAssetId(null);
    setUploadError(null);
    setUploadProgress(0);
  };

  const openCreate = async () => {
    await resetForm(true);
    setFeedback(null);
    setEditorMode("create");
  };

  const openEdit = async (item: MaterialRecord) => {
    await resetForm(true);
    setFeedback(null);
    setEditingId(item.id);
    setTitle(item.title);
    setDisplayOrder(item.display_order);
    setContentFormat(item.content_format);
    setContent(item.content ?? "");
    setGdriveUrl(item.gdrive_url ?? "");
    setExcerpt(item.excerpt);
    setIsPublished(item.is_published);
    setFileAssetId(item.file_asset_id);
    setFileUrl(item.file_url);
    setFileMimeType(item.file_mime_type);
    setFileName(item.file_name);
    setEditorMode("edit");
  };

  const handleFileUpload = async (file: File) => {
    setUploadError(null);

    if (
      !(ALLOWED_MATERIAL_MIME_TYPES as readonly string[]).includes(file.type)
    ) {
      setUploadError(
        "Unsupported file format. Please choose a JPG, PNG, WebP, AVIF image or a PDF document."
      );
      return;
    }
    if (file.size <= 0) {
      setUploadError("File cannot be empty.");
      return;
    }
    if (file.size > UPLOAD_VALIDATION_RULES.maxMaterialUploadBytes) {
      setUploadError("File exceeds the 25 MB upload limit.");
      return;
    }
    if (
      file.name.length > UPLOAD_VALIDATION_RULES.fileNameMax ||
      !UPLOAD_VALIDATION_RULES.fileNameRegex.test(file.name)
    ) {
      setUploadError(
        "File name must be 120 characters or fewer and use standard letters, numbers, spaces, dots, hyphens, or underscores."
      );
      return;
    }

    setUploading(true);
    setUploadProgress(15);

    try {
      const presignRes = await fetch("/api/admin/media/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          module: "materials",
        }),
      });
      const presignData = await presignRes.json();
      if (!presignRes.ok) {
        throw new Error(presignData.error ?? "Failed to prepare upload.");
      }

      setUploadProgress(45);
      const putRes = await fetch(presignData.presignedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error("Failed to upload file to storage.");
      }

      setUploadProgress(80);
      const confirmRes = await fetch("/api/admin/media/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          r2Key: presignData.r2Key,
          publicUrl: presignData.publicUrl,
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          module: "materials",
        }),
      });
      const confirmData = await confirmRes.json();
      if (!confirmRes.ok || !confirmData.asset) {
        throw new Error(confirmData.error ?? "Failed to confirm file upload.");
      }

      if (uploadedUnusedAssetId) {
        await cleanupOrphanedMediaAction(uploadedUnusedAssetId).catch(() => {});
      }

      setFileAssetId(confirmData.asset.id);
      setFileUrl(confirmData.asset.public_url);
      setFileMimeType(file.type);
      setFileName(file.name);
      setUploadedUnusedAssetId(confirmData.asset.id);
      setUploadProgress(100);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploading) return;

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setFeedback({ type: "err", text: "Material title must be at least 2 characters." });
      return;
    }
    if (
      (contentFormat === "markdown" || contentFormat === "plain_text") &&
      !content.trim()
    ) {
      setFeedback({ type: "err", text: "Please enter content for this material." });
      return;
    }
    if (contentFormat === "gdrive_link" && !gdriveUrl.trim()) {
      setFeedback({ type: "err", text: "Please enter a Google Drive link." });
      return;
    }
    if (contentFormat === "file_upload" && !fileAssetId) {
      setFeedback({ type: "err", text: "Please upload an image or PDF file." });
      return;
    }

    setSaving(true);
    setFeedback(null);

    const payload = {
      ...(editingId ? { id: editingId } : {}),
      title: trimmedTitle,
      display_order: displayOrder,
      content_format: contentFormat,
      content:
        contentFormat === "markdown" || contentFormat === "plain_text"
          ? content.trim()
          : null,
      gdrive_url: gdriveUrl.trim() || null,
      file_asset_id: contentFormat === "file_upload" ? fileAssetId : null,
      excerpt: excerpt.trim(),
      is_published: isPublished,
    };

    const optimisticRow: MaterialRecord = {
      id: editingId ?? `opt-mat-${optimisticMaterials.length + 1}`,
      slug: trimmedTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      display_order: displayOrder,
      title: trimmedTitle,
      content_format: contentFormat,
      content: payload.content,
      gdrive_url: payload.gdrive_url,
      file_asset_id: payload.file_asset_id,
      file_url: fileUrl,
      file_mime_type: fileMimeType,
      file_name: fileName,
      excerpt: payload.excerpt,
      is_published: isPublished,
    };

    startTransition(async () => {
      applyOptimisticMaterial({ type: "upsert", item: optimisticRow });
      const res = await upsertMaterialAction(payload);
      setSaving(false);

      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        router.refresh();
        return;
      }

      setUploadedUnusedAssetId(null);
      setFeedback({
        type: "ok",
        text: editingId ? "Material updated." : "Material added.",
        subtitle: trimmedTitle,
      });
      await resetForm(false);
      setEditorMode("closed");
      router.refresh();
    });
  };

  const handleDelete = (
    item: MaterialRecord,
    origin: ParticleOriginSnapshot | null
  ) => {
    setFeedback(null);
    startTransition(async () => {
      applyOptimisticMaterial({ type: "delete", id: item.id });
      const res = await deleteMaterialAction(item.id);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        router.refresh();
        return;
      }
      emitCrudParticles("delete", origin);
      setFeedback({ type: "ok", text: `Deleted "${item.title}".` });
      if (editingId === item.id) {
        await resetForm(false);
        setEditorMode("closed");
      }
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <CmsFeedbackBanner
        feedback={feedback}
        onDismiss={() => setFeedback(null)}
      />

      {/* Header */}
      <div className="rounded-deck border border-primary/18 bg-white/95 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl text-on-surface">
              Materials
            </h1>
            <span className="rounded-full bg-warm-sand/80 px-2.5 py-0.5 font-label text-[11px] uppercase text-on-surface-muted tabular-nums">
              {optimisticMaterials.length}
            </span>
          </div>
          <p className="text-sm text-on-surface-muted">
            Publish formation guides, PDFs, images, and reference documents for
            visitors.
          </p>
        </div>

        <CmsActionButton
          type="button"
          onClick={() => void openCreate()}
          className="shrink-0"
        >
          + Add Material
        </CmsActionButton>
      </div>

      {/* Create / Edit Workspace */}
      <AnimatePresence initial={false}>
        {editorMode !== "closed" && (
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="rounded-deck border border-primary/20 bg-white p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center justify-between gap-3 border-b border-primary/12 pb-4">
              <div>
                <span className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                  {editorMode === "edit" ? "Editing Material" : "New Material"}
                </span>
                <h2 className="mt-0.5 font-display text-xl text-on-surface">
                  {editorMode === "edit" ? title || "Update Material" : "Create Material"}
                </h2>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await resetForm(true);
                  setEditorMode("closed");
                }}
                className="rounded-full border border-primary/20 px-3.5 py-1.5 font-label text-[11px] uppercase text-on-surface-muted hover:bg-warm-sand/60 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-3 space-y-1.5">
                <label
                  htmlFor="material-title"
                  className="block font-label text-label-xs uppercase text-on-surface-muted"
                >
                  Material Title *
                </label>
                <input
                  id="material-title"
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Example: Youth Formation Handbook"
                  className="w-full h-11 rounded-xl border border-primary/25 bg-[#FAF7F2]/60 px-3.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="material-order"
                  className="block font-label text-label-xs uppercase text-on-surface-muted"
                >
                  Display Order *
                </label>
                <input
                  id="material-order"
                  type="number"
                  min={1}
                  max={999}
                  value={displayOrder}
                  onChange={(e) =>
                    setDisplayOrder(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full h-11 rounded-xl border border-primary/25 bg-[#FAF7F2]/60 px-3.5 text-sm tabular-nums text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            {/* Format selector with Tab Pill Glide */}
            <div className="space-y-2">
              <span className="block font-label text-label-xs uppercase text-on-surface-muted">
                Content Format
              </span>
              <div
                role="tablist"
                aria-label="Material content format"
                className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl border border-primary/18 bg-[#FAF7F2] p-1"
              >
                {FORMAT_OPTIONS.map((opt) => {
                  const active = contentFormat === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setContentFormat(opt.id)}
                      className={`relative rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                        active ? "text-on-primary" : "text-on-surface-muted hover:text-on-surface"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="material-format-pill"
                          transition={{ type: "spring", stiffness: 520, damping: 36 }}
                          className="absolute inset-0 rounded-lg bg-primary shadow-xs"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10 block text-xs font-medium">
                        {opt.label}
                      </span>
                      <span className="relative z-10 block text-[10px] opacity-80">
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Format-specific body */}
            {(contentFormat === "markdown" || contentFormat === "plain_text") && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="material-content"
                    className="block font-label text-label-xs uppercase text-on-surface-muted"
                  >
                    Content *
                  </label>
                  <textarea
                    id="material-content"
                    rows={10}
                    maxLength={20000}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write formation notes, instructions, or scripture reflections…"
                    className="w-full rounded-xl border border-primary/25 bg-[#FAF7F2]/50 p-4 text-sm leading-relaxed text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <span className="block font-label text-label-xs uppercase text-on-surface-muted">
                    Live Preview
                  </span>
                  <div className="h-[246px] overflow-y-auto rounded-xl border border-primary/15 bg-[#FAF7F2]/60 p-4">
                    {content.trim() ? (
                      <PrayerContentRenderer
                        format={contentFormat}
                        content={content}
                      />
                    ) : (
                      <p className="text-xs italic text-on-surface-muted">
                        Preview appears here as you type…
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {contentFormat === "file_upload" && (
              <div className="space-y-3">
                <span className="block font-label text-label-xs uppercase text-on-surface-muted">
                  Upload Document or Image (JPG, PNG, WebP, AVIF, PDF · Max 25 MB) *
                </span>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const f = e.dataTransfer.files?.[0];
                    if (f) void handleFileUpload(f);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                    dragOver
                      ? "border-primary bg-warm-sand/55"
                      : fileUrl
                        ? "border-emerald-700/40 bg-emerald-50/40"
                        : "border-primary/25 bg-[#FAF7F2]/70"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload(f);
                      e.target.value = "";
                    }}
                  />

                  {fileUrl ? (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white font-label text-xs uppercase">
                          {fileMimeType === "application/pdf" ? "PDF" : "IMG"}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-on-surface">
                            {fileName ?? "Uploaded file"}
                          </p>
                          <a
                            href={fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary underline"
                          >
                            Open uploaded file ↗
                          </a>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg border border-primary/25 bg-white px-3.5 py-2 font-label text-[11px] uppercase hover:bg-warm-sand cursor-pointer"
                      >
                        Replace File
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-sm text-on-surface">
                        Drag &amp; drop an image or PDF here, or{" "}
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => fileInputRef.current?.click()}
                          className="font-medium text-primary underline cursor-pointer"
                        >
                          browse device
                        </button>
                      </p>
                      <p className="text-xs text-on-surface-muted">
                        Accepted: JPG, PNG, WebP, AVIF, PDF · Max 25 MB
                      </p>
                    </div>
                  )}

                  {uploading && (
                    <div className="mt-4 space-y-1">
                      <div className="h-1.5 w-full rounded-full bg-primary/15 overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-200"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-on-surface-muted">
                        Uploading… {uploadProgress}%
                      </p>
                    </div>
                  )}
                </div>

                {uploadError && (
                  <p className="text-xs font-medium text-error-ink">
                    {uploadError}
                  </p>
                )}
              </div>
            )}

            {/* Optional Google Drive Link */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="material-excerpt"
                  className="block font-label text-label-xs uppercase text-on-surface-muted"
                >
                  Short Excerpt (Optional)
                </label>
                <input
                  id="material-excerpt"
                  type="text"
                  maxLength={280}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Short description shown on the public Materials list"
                  className="w-full h-11 rounded-xl border border-primary/25 bg-[#FAF7F2]/60 px-3.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="material-gdrive"
                  className="block font-label text-label-xs uppercase text-on-surface-muted"
                >
                  Google Drive Link{" "}
                  {contentFormat === "gdrive_link" ? "*" : "(Optional)"}
                </label>
                <input
                  id="material-gdrive"
                  type="url"
                  value={gdriveUrl}
                  onChange={(e) => setGdriveUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full h-11 rounded-xl border border-primary/25 bg-[#FAF7F2]/60 px-3.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-primary/12">
              <button
                type="button"
                role="switch"
                aria-checked={isPublished}
                onClick={() => setIsPublished((v) => !v)}
                className="flex items-center gap-3 text-left cursor-pointer"
              >
                <SquashToggleTrack
                  checked={isPublished}
                  size="md"
                  tone="emerald"
                />
                <span className="text-xs font-medium text-on-surface">
                  {isPublished ? "Published on Website" : "Saved as Draft"}
                </span>
              </button>

              <CmsActionButton
                type="submit"
                pending={saving}
                disabled={uploading}
                pendingLabel="Saving…"
              >
                {editingId ? "Update Material" : "Save Material"}
              </CmsActionButton>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Saved Materials List */}
      <div className="space-y-3">
        {optimisticMaterials.length === 0 ? (
          <div className="rounded-deck border border-dashed border-primary/25 bg-white/75 p-10 text-center">
            <p className="font-display text-lg text-on-surface">
              No materials added yet
            </p>
            <p className="mt-1 text-sm text-on-surface-muted">
              Click &ldquo;+ Add Material&rdquo; above to upload PDFs, images, or
              formation guides.
            </p>
          </div>
        ) : (
          optimisticMaterials.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-primary/18 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-warm-sand px-2 py-0.5 font-label text-[10px] uppercase text-on-surface-muted tabular-nums">
                    #{String(item.display_order).padStart(2, "0")}
                  </span>
                  <span className="rounded-full border border-primary/18 px-2 py-0.5 font-label text-[10px] uppercase text-on-surface-muted">
                    {item.content_format.replace("_", " ")}
                  </span>
                  {!item.is_published && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-label text-[10px] uppercase text-amber-900">
                      Draft
                    </span>
                  )}
                </div>
                <h3 className="font-display text-lg text-on-surface truncate">
                  {item.title}
                </h3>
                {item.excerpt && (
                  <p className="text-xs text-on-surface-muted line-clamp-1">
                    {item.excerpt}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void openEdit(item)}
                  className="cms-btn-press rounded-lg border border-primary/25 bg-soft-white px-3.5 py-1.5 font-label text-label-xs uppercase hover:bg-warm-sand cursor-pointer"
                >
                  Edit
                </button>
                <HoldConfirmButton
                  label="Delete"
                  holdingLabel="Deleting"
                  pendingLabel="Removing…"
                  ariaLabel={`Hold to delete ${item.title}`}
                  onConfirm={(origin) => handleDelete(item, origin)}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
