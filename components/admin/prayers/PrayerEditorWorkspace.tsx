"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { CmsActionButton } from "@/components/admin/CmsUiPrimitives";
import { SquashToggleTrack } from "@/components/ui/SquashToggle";
import { PrayerContentRenderer } from "@/components/prayer/PrayerContentRenderer";
import {
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import type { PrayerContentFormat, PrayerRecord } from "@/lib/cms/types";

export interface PrayerSubmitPayload {
  id?: string;
  prayer_name: string;
  display_order: number;
  content_format: PrayerContentFormat;
  prayer_content: string | null;
  gdrive_url: string | null;
  excerpt: string;
  is_published: boolean;
}

function generateExcerptFromText(raw: string): string {
  const cleaned = raw
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~`>[\]()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  if (cleaned.length <= 140) return cleaned;
  return `${cleaned.slice(0, 137).trim()}…`;
}

const FORMAT_OPTIONS: Array<{
  value: PrayerContentFormat;
  label: string;
  hint: string;
}> = [
  {
    value: "markdown",
    label: "Formatted Prayer",
    hint: "Use simple toolbar buttons for headings, bold text, and verses.",
  },
  {
    value: "plain_text",
    label: "Simple Text",
    hint: "Plain paragraphs exactly as typed.",
  },
  {
    value: "gdrive_link",
    label: "Google Drive Document",
    hint: "Link to a PDF or document hosted on Google Drive.",
  },
];

export function PrayerEditorWorkspace({
  mode,
  initialPrayer,
  nextOrder,
  saving,
  headingRef,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  initialPrayer: PrayerRecord | null;
  nextOrder: number;
  saving: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onCancel: () => void;
  onSubmit: (
    payload: PrayerSubmitPayload,
    origin: ParticleOriginSnapshot | null
  ) => Promise<void>;
}) {
  const prefersReduced = useReducedMotion();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const saveWrapRef = useRef<HTMLSpanElement | null>(null);

  const baseline = useMemo(
    () => ({
      prayerName: initialPrayer?.prayer_name ?? "",
      displayOrder: initialPrayer?.display_order ?? nextOrder,
      contentFormat: (initialPrayer?.content_format ??
        "markdown") as PrayerContentFormat,
      prayerContent: initialPrayer?.prayer_content ?? "",
      gdriveUrl: initialPrayer?.gdrive_url ?? "",
      excerpt: initialPrayer?.excerpt ?? "",
      isPublished: initialPrayer?.is_published ?? true,
    }),
    [initialPrayer, nextOrder]
  );

  const [prayerName, setPrayerName] = useState(baseline.prayerName);
  const [displayOrder, setDisplayOrder] = useState(baseline.displayOrder);
  const [contentFormat, setContentFormat] = useState<PrayerContentFormat>(
    baseline.contentFormat
  );
  const [prayerContent, setPrayerContent] = useState(baseline.prayerContent);
  const [gdriveUrl, setGdriveUrl] = useState(baseline.gdriveUrl);
  const [excerpt, setExcerpt] = useState(baseline.excerpt);
  const [isPublished, setIsPublished] = useState(baseline.isPublished);

  const [viewMode, setViewMode] = useState<"split" | "write" | "preview">(
    "split"
  );
  const [mobileTab, setMobileTab] = useState<"write" | "preview">("write");
  const [showMoreOptions, setShowMoreOptions] = useState(
    Boolean(
      initialPrayer?.excerpt ||
        initialPrayer?.gdrive_url ||
        (initialPrayer && !initialPrayer.is_published)
    )
  );
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const isDirty =
    prayerName !== baseline.prayerName ||
    displayOrder !== baseline.displayOrder ||
    contentFormat !== baseline.contentFormat ||
    prayerContent !== baseline.prayerContent ||
    gdriveUrl !== baseline.gdriveUrl ||
    excerpt !== baseline.excerpt ||
    isPublished !== baseline.isPublished;

  const isRequiredMissing =
    prayerName.trim().length < 2 ||
    (contentFormat === "gdrive_link"
      ? !gdriveUrl.trim()
      : !prayerContent.trim());

  const applyFormatSnippet = (
    prefix: string,
    suffix = "",
    placeholder = "text"
  ) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? prayerContent.length;
    const end = el.selectionEnd ?? prayerContent.length;
    const selected = prayerContent.slice(start, end);
    const inner = selected || placeholder;
    const updated =
      prayerContent.slice(0, start) +
      prefix +
      inner +
      suffix +
      prayerContent.slice(end);
    setPrayerContent(updated);
    setFieldErrors((prev) => {
      if (!prev.prayerContent) return prev;
      const copy = { ...prev };
      delete copy.prayerContent;
      return copy;
    });
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + prefix.length + inner.length + suffix.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const applyLinePrefix = (linePrefix: string, fallback = "Prayer line") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? prayerContent.length;
    const before = prayerContent.slice(0, start);
    const needsNewline = before.length > 0 && !before.endsWith("\n");
    const insertion = `${needsNewline ? "\n" : ""}${linePrefix}${fallback}`;
    const updated = before + insertion + prayerContent.slice(start);
    setPrayerContent(updated);
    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + insertion.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const validateAndSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    const errs: Record<string, string> = {};
    if (prayerName.trim().length < 2) {
      errs.prayerName = "Please enter a prayer name (at least 2 characters).";
    }
    if (contentFormat === "gdrive_link") {
      if (!gdriveUrl.trim()) {
        errs.gdriveUrl = "Please paste the Google Drive link for this prayer.";
      }
    } else if (!prayerContent.trim()) {
      errs.prayerContent = "Please write or paste the prayer text above.";
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const finalExcerpt =
      excerpt.trim() ||
      (contentFormat !== "gdrive_link"
        ? generateExcerptFromText(prayerContent)
        : "");

    await onSubmit(
      {
        id: mode === "edit" && initialPrayer ? initialPrayer.id : undefined,
        prayer_name: prayerName.trim(),
        display_order: Math.max(1, displayOrder),
        content_format: contentFormat,
        prayer_content:
          contentFormat === "gdrive_link" ? null : prayerContent.trim(),
        gdrive_url: gdriveUrl.trim() || null,
        excerpt: finalExcerpt,
        is_published: isPublished,
      },
      snapshotElementCenter(saveWrapRef.current)
    );
  };

  const handleRequestCancel = () => {
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onCancel();
  };

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      aria-label={mode === "edit" ? "Edit Prayer" : "Add a Prayer"}
      className="rounded-2xl border border-primary/20 bg-white p-5 sm:p-8 shadow-[0_10px_28px_-18px_rgba(111,78,55,0.18)]"
    >
      {/* Workspace Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-primary/12 pb-5">
        <div>
          <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
            {mode === "edit" ? "Editing Existing Prayer" : "New Prayer"}
          </span>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="mt-1 font-display text-2xl text-on-surface focus:outline-none"
          >
            {mode === "edit"
              ? initialPrayer?.prayer_name || "Edit Prayer"
              : "Write a New Prayer"}
          </h2>
        </div>

        <button
          type="button"
          onClick={handleRequestCancel}
          className="cms-btn-press rounded-lg border border-primary/20 bg-white px-3.5 py-2 text-xs font-medium text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer"
        >
          Cancel
        </button>
      </div>

      {/* Unsaved Changes Warning */}
      {confirmDiscard && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-700/25 bg-amber-50/90 px-4 py-3 text-xs text-amber-950">
          <span className="font-medium">
            You have unsaved changes to this prayer. Discard them?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDiscard(false)}
              className="rounded-lg border border-amber-900/20 bg-white px-3 py-1.5 font-medium text-on-surface hover:bg-warm-sand cursor-pointer"
            >
              Keep Writing
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg bg-red-700 px-3 py-1.5 font-medium text-white hover:bg-red-800 cursor-pointer"
            >
              Discard Changes
            </button>
          </div>
        </div>
      )}

      <form onSubmit={validateAndSubmit} className="mt-6 space-y-6">
        {/* 1. Prayer Name */}
        <div>
          <label
            htmlFor="prayer-name-input"
            className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
          >
            Prayer Name <span className="text-red-700">*</span>
          </label>
          <input
            id="prayer-name-input"
            type="text"
            maxLength={140}
            value={prayerName}
            onChange={(e) => {
              setPrayerName(e.target.value);
              if (fieldErrors.prayerName) {
                setFieldErrors((p) => {
                  const copy = { ...p };
                  delete copy.prayerName;
                  return copy;
                });
              }
            }}
            placeholder="Example: Our Father"
            aria-invalid={Boolean(fieldErrors.prayerName)}
            className={`w-full h-12 rounded-xl border bg-[#FFFEFC] px-4 font-display text-base sm:text-lg text-on-surface placeholder:text-on-surface-muted/55 focus:outline-none focus:ring-2 focus:ring-primary/25 ${
              fieldErrors.prayerName
                ? "border-red-700/70"
                : "border-primary/25"
            }`}
          />
          {fieldErrors.prayerName && (
            <p className="mt-1.5 text-xs text-red-700">
              {fieldErrors.prayerName}
            </p>
          )}
        </div>

        {/* 2. Content Format Selector */}
        <div>
          <span className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-2">
            How would you like to add this prayer?
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {FORMAT_OPTIONS.map((opt) => {
              const active = contentFormat === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setContentFormat(opt.value)}
                  className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    active
                      ? "border-primary bg-[#FAF5EE] shadow-xs"
                      : "border-primary/15 bg-white hover:border-primary/30"
                  }`}
                >
                  <p className="text-xs font-semibold text-on-surface">
                    {opt.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-on-surface-muted">
                    {opt.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Dominant Writing Surface + Live Preview */}
        {contentFormat !== "gdrive_link" ? (
          <div className="space-y-3">
            {/* Toolbar & View Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <label
                  htmlFor="prayer-content-textarea"
                  className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted"
                >
                  Prayer Content <span className="text-red-700">*</span>
                </label>
                <p className="text-xs text-on-surface-muted mt-0.5">
                  Write or paste the prayer below.{" "}
                  {contentFormat === "markdown"
                    ? "Use the buttons to add headings, bold words, or verse quotes."
                    : "Line breaks will be preserved."}
                </p>
              </div>

              {/* Desktop View Toggle */}
              <div className="hidden lg:inline-flex rounded-lg border border-primary/20 bg-[#FAF7F2] p-0.5 text-xs">
                {(
                  [
                    { id: "split", label: "Split View" },
                    { id: "write", label: "Write Only" },
                    { id: "preview", label: "Preview Only" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                      viewMode === m.id
                        ? "bg-white text-on-surface shadow-xs"
                        : "text-on-surface-muted hover:text-on-surface"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Mobile Write/Preview Switcher */}
              <div
                role="tablist"
                aria-label="Prayer editor view mode"
                className="grid grid-cols-2 w-full lg:hidden rounded-xl border border-primary/20 bg-[#FAF7F2] p-1 text-xs"
              >
                {(["write", "preview"] as const).map((tab) => {
                  const active = mobileTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setMobileTab(tab)}
                      className={`relative min-h-10 rounded-lg px-3 py-2 font-medium capitalize cursor-pointer transition-colors ${
                        active ? "text-on-surface" : "text-on-surface-muted"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="prayer-mobile-tab-pill"
                          transition={{
                            type: "spring",
                            stiffness: prefersReduced ? 1000 : 520,
                            damping: prefersReduced ? 100 : 34,
                          }}
                          className="absolute inset-0 rounded-lg bg-white shadow-xs"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">
                        {tab === "write" ? "Write Prayer" : "Preview"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visual Formatting Toolbar (Markdown mode) */}
            {contentFormat === "markdown" && (
              <div
                role="toolbar"
                aria-label="Prayer formatting tools"
                className="flex flex-wrap items-center gap-1.5 rounded-xl border border-primary/15 bg-[#FAF7F2] px-2.5 py-2"
              >
                <ToolbarBtn
                  label="Heading"
                  title="Insert a section heading"
                  onClick={() => applyLinePrefix("## ", "Opening Prayer")}
                />
                <ToolbarBtn
                  label="Subheading"
                  title="Insert a subheading"
                  onClick={() => applyLinePrefix("### ", "Response")}
                />
                <span className="h-4 w-px bg-primary/15 mx-0.5" />
                <ToolbarBtn
                  label="Bold"
                  title="Make selected text bold"
                  className="font-bold"
                  onClick={() => applyFormatSnippet("**", "**", "Lord, hear us")}
                />
                <ToolbarBtn
                  label="Italic"
                  title="Make selected text italic"
                  className="italic"
                  onClick={() => applyFormatSnippet("*", "*", "Amen.")}
                />
                <span className="h-4 w-px bg-primary/15 mx-0.5" />
                <ToolbarBtn
                  label="Quote"
                  title="Format as a Scripture or response quote"
                  onClick={() => applyLinePrefix("> ", "In the name of the Father...")}
                />
                <ToolbarBtn
                  label="• List"
                  title="Add a bullet point"
                  onClick={() => applyLinePrefix("- ", "Intention")}
                />
                <ToolbarBtn
                  label="1. List"
                  title="Add a numbered line"
                  onClick={() => applyLinePrefix("1. ", "First decade")}
                />
              </div>
            )}

            {/* Editor & Live Preview Grid */}
            <div
              className={`grid gap-4 ${
                viewMode === "split"
                  ? "grid-cols-1 lg:grid-cols-2"
                  : "grid-cols-1"
              }`}
            >
              {/* Writing Canvas */}
              <div
                className={`${
                  mobileTab === "preview" ? "hidden lg:block" : "block"
                } ${viewMode === "preview" ? "lg:hidden" : ""}`}
              >
                <textarea
                  ref={textareaRef}
                  id="prayer-content-textarea"
                  rows={13}
                  value={prayerContent}
                  onChange={(e) => {
                    setPrayerContent(e.target.value);
                    if (fieldErrors.prayerContent) {
                      setFieldErrors((p) => {
                        const copy = { ...p };
                        delete copy.prayerContent;
                        return copy;
                      });
                    }
                  }}
                  placeholder={
                    contentFormat === "markdown"
                      ? "Start typing the prayer here…\n\nTip: Leave a blank line between stanzas or paragraphs. Use the toolbar buttons above if you'd like headings or bold text."
                      : "Start typing the prayer here…\n\nLeave a blank line between stanzas or paragraphs."
                  }
                  aria-invalid={Boolean(fieldErrors.prayerContent)}
                  className={`w-full min-h-[220px] sm:min-h-[300px] rounded-xl border bg-[#FFFEFC] p-4 sm:p-5 font-body text-base sm:text-[15px] leading-relaxed text-on-surface placeholder:text-on-surface-muted/60 focus:outline-none focus:ring-2 focus:ring-primary/25 transition-shadow ${
                    fieldErrors.prayerContent
                      ? "border-red-700/70"
                      : "border-primary/25"
                  }`}
                />
                {fieldErrors.prayerContent && (
                  <p className="mt-1.5 text-xs text-red-700">
                    {fieldErrors.prayerContent}
                  </p>
                )}
              </div>

              {/* Live Public Preview */}
              <div
                className={`${
                  mobileTab === "write" ? "hidden lg:block" : "block"
                } ${viewMode === "write" ? "lg:hidden" : ""}`}
              >
                <div className="min-h-[220px] sm:min-h-[300px] rounded-xl border border-primary/15 bg-[#FAF7F2]/80 p-4 sm:p-6">
                  <div className="mb-3 flex items-center justify-between border-b border-primary/10 pb-2">
                    <span className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                      Website Reader Preview
                    </span>
                    <span className="text-[11px] text-on-surface-muted">
                      Updates live
                    </span>
                  </div>

                  {prayerContent.trim() ? (
                    <div className="max-w-prose">
                      {prayerName.trim() && (
                        <h3 className="mb-3 font-display text-2xl text-on-surface">
                          {prayerName}
                        </h3>
                      )}
                      <PrayerContentRenderer
                        format={contentFormat}
                        content={prayerContent}
                        gdriveUrl={gdriveUrl || null}
                      />
                    </div>
                  ) : (
                    <div className="flex min-h-[210px] flex-col items-center justify-center text-center px-4">
                      <p className="font-display text-base text-on-surface-muted">
                        Live preview will appear here
                      </p>
                      <p className="mt-1 max-w-xs text-xs text-on-surface-muted/80">
                        Begin typing your prayer to see how it will look to
                        visitors on the Jesus Youth Pala website.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Google Drive Link Primary Mode */
          <div className="rounded-xl border border-primary/20 bg-[#FAF7F2] p-5 space-y-3">
            <label
              htmlFor="prayer-gdrive-required"
              className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted"
            >
              Google Drive Document Link <span className="text-red-700">*</span>
            </label>
            <input
              id="prayer-gdrive-required"
              type="url"
              value={gdriveUrl}
              onChange={(e) => {
                setGdriveUrl(e.target.value);
                if (fieldErrors.gdriveUrl) {
                  setFieldErrors((p) => {
                    const copy = { ...p };
                    delete copy.gdriveUrl;
                    return copy;
                  });
                }
              }}
              placeholder="https://drive.google.com/file/d/..."
              aria-invalid={Boolean(fieldErrors.gdriveUrl)}
              className={`w-full h-11 rounded-lg border bg-white px-3.5 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                fieldErrors.gdriveUrl
                  ? "border-red-700/70"
                  : "border-primary/25"
              }`}
            />
            {fieldErrors.gdriveUrl && (
              <p className="text-xs text-red-700">{fieldErrors.gdriveUrl}</p>
            )}
            <p className="text-xs text-on-surface-muted">
              Make sure the Google Drive file sharing is set to &ldquo;Anyone with
              the link can view&rdquo;.
            </p>
          </div>
        )}

        {/* 4. Progressive Disclosure — More Options */}
        <div className="rounded-xl border border-primary/15 bg-[#FAF7F2]/60">
          <button
            type="button"
            onClick={() => setShowMoreOptions((v) => !v)}
            aria-expanded={showMoreOptions}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-medium text-on-surface hover:bg-[#FAF7F2] rounded-xl cursor-pointer transition-colors"
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2">
              <span className="uppercase tracking-wider text-on-surface-muted">
                More Options
              </span>
              <span className="text-on-surface-muted/80 font-normal">
                (Excerpt, display order, Drive link &amp; visibility)
              </span>
            </div>
            <span className="shrink-0 font-label text-[11px] uppercase text-primary">
              {showMoreOptions ? "Hide −" : "Show +"}
            </span>
          </button>

          {showMoreOptions && (
            <div className="border-t border-primary/12 p-4 sm:p-5 space-y-5">
              {/* Short Excerpt */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="prayer-excerpt-input"
                    className="text-xs font-medium uppercase tracking-wider text-on-surface-muted"
                  >
                    Short Excerpt (Optional)
                  </label>
                  {contentFormat !== "gdrive_link" && prayerContent.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        setExcerpt(generateExcerptFromText(prayerContent))
                      }
                      className="text-xs font-medium text-primary hover:underline cursor-pointer"
                    >
                      Auto-generate from prayer
                    </button>
                  )}
                </div>
                <input
                  id="prayer-excerpt-input"
                  type="text"
                  maxLength={280}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="A short opening line shown in the public prayer list…"
                  className="w-full h-11 rounded-lg border border-primary/20 bg-white px-3.5 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
                <p className="mt-1 text-xs text-on-surface-muted">
                  Appears in the public prayer listing. If left blank, we will
                  generate one automatically from the opening lines.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {/* Display Order */}
                <div className="min-w-0">
                  <label
                    htmlFor="prayer-order-input"
                    className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                  >
                    Display Order
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Move order earlier"
                      onClick={() =>
                        setDisplayOrder((n) => Math.max(1, n - 1))
                      }
                      className="h-10 w-10 shrink-0 rounded-lg border border-primary/20 bg-white text-sm font-medium text-on-surface hover:bg-warm-sand cursor-pointer"
                    >
                      −
                    </button>
                    <input
                      id="prayer-order-input"
                      type="number"
                      min={1}
                      max={999}
                      value={displayOrder}
                      onChange={(e) =>
                        setDisplayOrder(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="h-10 w-20 min-w-0 rounded-lg border border-primary/20 bg-white text-center text-base sm:text-sm font-medium tabular-nums text-on-surface"
                    />
                    <button
                      type="button"
                      aria-label="Move order later"
                      onClick={() =>
                        setDisplayOrder((n) => Math.min(999, n + 1))
                      }
                      className="h-10 w-10 shrink-0 rounded-lg border border-primary/20 bg-white text-sm font-medium text-on-surface hover:bg-warm-sand cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Published Switch */}
                <div className="min-w-0 flex items-end">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPublished}
                    onClick={() => setIsPublished((v) => !v)}
                    className={`flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors cursor-pointer ${
                      isPublished
                        ? "border-emerald-700/30 bg-emerald-50/70"
                        : "border-amber-700/30 bg-amber-50/70"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-on-surface">
                        {isPublished ? "Published on Website" : "Saved as Draft"}
                      </p>
                      <p className="text-[11px] text-on-surface-muted">
                        {isPublished
                          ? "Visible in the public Prayer Corner."
                          : "Hidden from visitors until published."}
                      </p>
                    </div>
                    <SquashToggleTrack
                      checked={isPublished}
                      size="md"
                      tone="emerald"
                      offClassName="border-amber-600/35 bg-amber-300"
                    />
                  </button>
                </div>
              </div>

              {/* Optional Reference Drive Link (when not in gdrive_link mode) */}
              {contentFormat !== "gdrive_link" && (
                <div>
                  <label
                    htmlFor="prayer-gdrive-optional"
                    className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                  >
                    Reference Document Link (Optional)
                  </label>
                  <input
                    id="prayer-gdrive-optional"
                    type="url"
                    value={gdriveUrl}
                    onChange={(e) => setGdriveUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/..."
                    className="w-full h-11 rounded-lg border border-primary/20 bg-white px-3.5 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                  <p className="mt-1 text-xs text-on-surface-muted">
                    Optional Google Drive link if you also want visitors to
                    download a PDF or printable sheet.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 5. Footer Save Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-primary/12 pt-5">
          <p className="text-xs text-on-surface-muted">
            {isRequiredMissing
              ? "Enter a prayer name and content to enable saving."
              : "Ready to save."}
          </p>
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={handleRequestCancel}
              disabled={saving}
              className="cms-btn-press min-h-11 sm:min-h-0 rounded-lg border border-primary/20 bg-white px-4 py-2.5 text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <span ref={saveWrapRef} className="inline-flex">
              <CmsActionButton
                type="submit"
                disabled={isRequiredMissing}
                pending={saving}
                pendingLabel="Saving prayer…"
                className="w-full sm:w-auto min-h-11 sm:min-h-0 rounded-lg px-6 py-2.5"
              >
                {mode === "edit" ? "Update Prayer" : "Save Prayer"}
              </CmsActionButton>
            </span>
          </div>
        </div>
      </form>
    </motion.section>
  );
}

function ToolbarBtn({
  label,
  title,
  onClick,
  className = "",
}: {
  label: string;
  title: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`min-h-9 sm:min-h-0 rounded-md border border-primary/15 bg-white px-3 py-1.5 sm:px-2.5 sm:py-1 text-xs text-on-surface hover:border-primary/35 hover:bg-[#FAF5EE] cursor-pointer transition-colors ${className}`}
    >
      {label}
    </button>
  );
}
