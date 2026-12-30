"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  R2ImageUploader,
  type R2ImageUploaderHandle,
} from "@/components/admin/R2ImageUploader";
import {
  MagneticSaveButton,
  OriginTeamSelector,
  type SaveButtonPhase,
} from "@/components/admin/gallery/GalleryMotionPrimitives";
import {
  emitCrudParticles,
  snapshotElementCenter,
} from "@/components/ui/CrudParticles";
import type {
  ActivityRecord,
  AnnouncementRecord,
  TeamRecord,
} from "@/lib/cms/types";

export type ActivityFocusField = "title" | "date" | "image" | "description";
export type AnnouncementFocusField = "title" | "date" | "description";

export interface ActivitySavePayload {
  id?: string;
  title: string;
  activity_date: string;
  cover_image_id: string | null;
  fallback_image_url: string | null;
  image_alt: string;
  summary: string;
  description: string;
  team_id: string | null;
  display_order?: number;
  is_published: boolean;
}

export interface AnnouncementSavePayload {
  id?: string;
  title: string;
  announced_date: string;
  description: string;
  is_new: boolean;
  team_id: string | null;
  display_order?: number;
  is_published: boolean;
}

function DrawerShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <motion.div
        initial={
          prefersReduced
            ? false
            : { x: "100%", opacity: 0.9 }
        }
        animate={{ x: 0, opacity: 1 }}
        exit={prefersReduced ? { opacity: 0 } : { x: "100%", opacity: 0.8 }}
        transition={{ type: "spring", stiffness: 360, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-[92dvh] sm:h-full w-full sm:max-w-[540px] flex-col rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-primary/20 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-primary/12 px-5 py-4 sm:px-6 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl text-on-surface truncate">
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-muted">{subtitle}</p>
          </div>
          <button
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-white text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      </motion.div>
    </div>
  );
}

function SquashSwitch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [squashing, setSquashing] = useState(false);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={(e) => {
        const next = !checked;
        setSquashing(true);
        setTimeout(() => setSquashing(false), 260);
        if (next && !prefersReduced) {
          emitCrudParticles("create", snapshotElementCenter(e.currentTarget));
        }
        onChange(next);
      }}
      className={`flex w-full items-center justify-between gap-4 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
        checked
          ? "border-emerald-700/30 bg-emerald-50/70"
          : "border-primary/18 bg-[#FAF7F2]/60 hover:border-primary/30"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-on-surface">{label}</p>
        <p className="text-[11px] text-on-surface-muted">{description}</p>
      </div>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-emerald-700" : "bg-[#E5DCD2]"
        }`}
      >
        <motion.span
          animate={
            prefersReduced
              ? { x: checked ? 22 : 3 }
              : {
                  x: checked ? 22 : 3,
                  scaleX: squashing ? 1.24 : 1,
                  scaleY: squashing ? 0.84 : 1,
                }
          }
          transition={{ type: "spring", stiffness: 520, damping: 28 }}
          className="inline-block h-4 w-4 rounded-full bg-white shadow-sm"
        />
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Activity Form Drawer                                                       */
/* -------------------------------------------------------------------------- */
export function ActivityFormDrawer({
  activity,
  allowedTeams,
  isSuperAdmin,
  focusField,
  savePhase,
  onClose,
  onSave,
}: {
  activity: ActivityRecord | null;
  allowedTeams: Pick<TeamRecord, "id" | "name">[];
  isSuperAdmin: boolean;
  focusField?: ActivityFocusField | null;
  savePhase: SaveButtonPhase;
  onClose: () => void;
  onSave: (payload: ActivitySavePayload, previewUrl: string | null) => Promise<void>;
}) {
  const uploaderRef = useRef<R2ImageUploaderHandle | null>(null);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const dateRef = useRef<HTMLInputElement | null>(null);
  const imageWrapRef = useRef<HTMLDivElement | null>(null);
  const descRef = useRef<HTMLTextAreaElement | null>(null);

  const [title, setTitle] = useState(activity?.title ?? "");
  const [activityDate, setActivityDate] = useState(
    activity?.activity_date ?? new Date().toISOString().slice(0, 10)
  );
  const [teamChoice, setTeamChoice] = useState(
    activity ? (activity.team_id ? activity.team_id : "__general__") : ""
  );
  const [coverImageId, setCoverImageId] = useState<string | null>(
    activity?.cover_image_id ?? null
  );
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(
    activity?.cover_image_id ? activity.image_url : null
  );
  const [fallbackImageUrl, setFallbackImageUrl] = useState<string | null>(
    activity && !activity.cover_image_id ? activity.image_url : null
  );
  const [imageAlt, setImageAlt] = useState(activity?.image_alt ?? "");
  const [summary, setSummary] = useState(activity?.summary ?? "");
  const [description, setDescription] = useState(activity?.description ?? "");
  const [isPublished, setIsPublished] = useState(
    activity?.is_published ?? false
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [highlighted, setHighlighted] = useState<ActivityFocusField | null>(
    focusField ?? null
  );

  useEffect(() => {
    if (!focusField) return;
    const timer = setTimeout(() => {
      const target =
        focusField === "title"
          ? titleRef.current
          : focusField === "date"
          ? dateRef.current
          : focusField === "image"
          ? imageWrapRef.current
          : descRef.current;
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (target && "focus" in target) {
        (target as HTMLElement).focus({ preventScroll: true });
      }
    }, 180);
    const clearTimer = setTimeout(() => setHighlighted(null), 1600);
    return () => {
      clearTimeout(timer);
      clearTimeout(clearTimer);
    };
  }, [focusField]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savePhase === "loading") return;

    const errs: Record<string, string> = {};
    if (title.trim().length < 2) errs.title = "Enter an activity title (min 2 chars).";
    if (!activityDate) errs.activityDate = "Select an activity date.";
    if (imageAlt.trim().length < 2) errs.imageAlt = "Enter descriptive image alt text.";
    if (summary.trim().length < 10) errs.summary = "Summary must be at least 10 characters.";
    if (description.trim().length < 10)
      errs.description = "Description must be at least 10 characters.";

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    let nextImageId = coverImageId;
    let nextPreview = coverImageUrl ?? fallbackImageUrl;
    let nextFallback = fallbackImageUrl;

    if (uploaderRef.current?.hasStagedFile()) {
      const uploaded = await uploaderRef.current.commitUpload(
        imageAlt.trim() || title.trim()
      );
      if (!uploaded) {
        setErrors({ image: "Image upload failed. Please try again." });
        return;
      }
      nextImageId = uploaded.id;
      nextPreview = uploaded.public_url;
      nextFallback = null;
      setCoverImageId(uploaded.id);
      setCoverImageUrl(uploaded.public_url);
      setFallbackImageUrl(null);
    }

    const resolvedTeamId =
      teamChoice && teamChoice !== "__general__" ? teamChoice : null;

    await onSave(
      {
        id: activity?.id,
        title: title.trim(),
        activity_date: activityDate,
        cover_image_id: nextImageId,
        fallback_image_url: nextFallback,
        image_alt: imageAlt.trim(),
        summary: summary.trim(),
        description: description.trim(),
        team_id: resolvedTeamId,
        ...(activity?.display_order
          ? { display_order: activity.display_order }
          : {}),
        is_published: isPublished,
      },
      nextPreview
    );
  };

  return (
    <DrawerShell
      title={activity ? "Edit Activity" : "New Activity Story"}
      subtitle={
        activity
          ? "Update story details, cover image, or publishing status."
          : "Share a recent event or ministry highlight."
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic information */}
        <section className="space-y-4">
          <h3 className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
            Basic Information
          </h3>

          <div
            className={`rounded-xl transition-all ${
              highlighted === "title" ? "cms-invalid-shimmer p-1 -m-1" : ""
            }`}
          >
            <label
              htmlFor="act-title"
              className="block text-xs font-medium text-on-surface mb-1.5"
            >
              Activity Title <span className="text-red-700">*</span>
            </label>
            <input
              ref={titleRef}
              id="act-title"
              type="text"
              maxLength={160}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrors((p) => ({ ...p, title: "" }));
              }}
              placeholder="e.g. Christmas Carol Night"
              className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                errors.title ? "border-red-700/70" : "border-primary/25"
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-700">{errors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              className={`rounded-xl transition-all ${
                highlighted === "date" ? "cms-invalid-shimmer p-1 -m-1" : ""
              }`}
            >
              <label
                htmlFor="act-date"
                className="block text-xs font-medium text-on-surface mb-1.5"
              >
                Date <span className="text-red-700">*</span>
              </label>
              <input
                ref={dateRef}
                id="act-date"
                type="date"
                value={activityDate}
                onChange={(e) => setActivityDate(e.target.value)}
                className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                  errors.activityDate ? "border-red-700/70" : "border-primary/25"
                }`}
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-on-surface mb-1.5">
                Team (Optional)
              </span>
              <OriginTeamSelector
                value={teamChoice}
                allowedTeams={allowedTeams}
                isSuperAdmin={isSuperAdmin}
                onChange={setTeamChoice}
              />
            </div>
          </div>
        </section>

        {/* Cover image */}
        <section
          ref={imageWrapRef}
          className={`space-y-2.5 border-t border-primary/10 pt-5 rounded-xl ${
            highlighted === "image" ? "cms-invalid-shimmer p-1 -m-1" : ""
          }`}
        >
          <h3 className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
            Cover Image
          </h3>
          <R2ImageUploader
            ref={uploaderRef}
            module="activities"
            deferred={true}
            currentImageUrl={coverImageUrl ?? fallbackImageUrl}
            altText={imageAlt || title}
            label="Upload Cover Image"
            onUploaded={(asset) => {
              setCoverImageId(asset.id);
              setCoverImageUrl(asset.public_url);
              setFallbackImageUrl(null);
            }}
            onClear={() => {
              setCoverImageId(null);
              setCoverImageUrl(null);
              setFallbackImageUrl(null);
            }}
          />
          {errors.image && (
            <p className="text-xs text-red-700">{errors.image}</p>
          )}
        </section>

        {/* Content */}
        <section className="space-y-4 border-t border-primary/10 pt-5">
          <h3 className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
            Content
          </h3>

          <div>
            <label
              htmlFor="act-alt"
              className="block text-xs font-medium text-on-surface mb-1.5"
            >
              Image Alt Text <span className="text-red-700">*</span>
            </label>
            <input
              id="act-alt"
              type="text"
              maxLength={300}
              value={imageAlt}
              onChange={(e) => {
                setImageAlt(e.target.value);
                setErrors((p) => ({ ...p, imageAlt: "" }));
              }}
              placeholder="Young people singing carols with candles…"
              className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                errors.imageAlt ? "border-red-700/70" : "border-primary/25"
              }`}
            />
            {errors.imageAlt && (
              <p className="mt-1 text-xs text-red-700">{errors.imageAlt}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="act-summary"
              className="block text-xs font-medium text-on-surface mb-1.5"
            >
              Short Summary <span className="text-red-700">*</span>
            </label>
            <textarea
              id="act-summary"
              rows={2}
              maxLength={500}
              value={summary}
              onChange={(e) => {
                setSummary(e.target.value);
                setErrors((p) => ({ ...p, summary: "" }));
              }}
              placeholder="Brief teaser shown on the activity card…"
              className={`w-full rounded-xl border bg-white p-3.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                errors.summary ? "border-red-700/70" : "border-primary/25"
              }`}
            />
            {errors.summary && (
              <p className="mt-1 text-xs text-red-700">{errors.summary}</p>
            )}
          </div>

          <div
            className={`rounded-xl transition-all ${
              highlighted === "description" ? "cms-invalid-shimmer p-1 -m-1" : ""
            }`}
          >
            <label
              htmlFor="act-description"
              className="block text-xs font-medium text-on-surface mb-1.5"
            >
              Full Story Description <span className="text-red-700">*</span>
            </label>
            <textarea
              ref={descRef}
              id="act-description"
              rows={5}
              maxLength={5000}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((p) => ({ ...p, description: "" }));
              }}
              placeholder="Write the full story of the activity…"
              className={`w-full rounded-xl border bg-white p-3.5 text-base sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                errors.description ? "border-red-700/70" : "border-primary/25"
              }`}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-700">{errors.description}</p>
            )}
          </div>
        </section>

        {/* Publishing */}
        <section className="space-y-4 border-t border-primary/10 pt-5">
          <SquashSwitch
            label="Published on landing page"
            description={
              isPublished
                ? "Visible to visitors in the Activities section."
                : "Saved as a draft until you publish."
            }
            checked={isPublished}
            onChange={setIsPublished}
          />

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-primary/20 bg-white px-4 text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
            >
              Cancel
            </button>
            <MagneticSaveButton
              phase={savePhase}
              idleLabel={activity ? "Update Activity" : "Create Activity"}
            />
          </div>
        </section>
      </form>
    </DrawerShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Announcement Form Drawer                                                   */
/* -------------------------------------------------------------------------- */
export function AnnouncementFormDrawer({
  announcement,
  allowedTeams,
  isSuperAdmin,
  focusField,
  savePhase,
  onClose,
  onSave,
}: {
  announcement: AnnouncementRecord | null;
  allowedTeams: Pick<TeamRecord, "id" | "name">[];
  isSuperAdmin: boolean;
  focusField?: AnnouncementFocusField | null;
  savePhase: SaveButtonPhase;
  onClose: () => void;
  onSave: (payload: AnnouncementSavePayload) => Promise<void>;
}) {
  const prefersReduced = useReducedMotion();
  const titleRef = useRef<HTMLInputElement | null>(null);
  const dateRef = useRef<HTMLInputElement | null>(null);
  const descRef = useRef<HTMLTextAreaElement | null>(null);

  const [title, setTitle] = useState(announcement?.title ?? "");
  const [announcedDate, setAnnouncedDate] = useState(
    announcement?.announced_date ?? new Date().toISOString().slice(0, 10)
  );
  const [teamChoice, setTeamChoice] = useState(
    announcement
      ? announcement.team_id
        ? announcement.team_id
        : "__general__"
      : ""
  );
  const [description, setDescription] = useState(
    announcement?.description ?? ""
  );
  const [isNew, setIsNew] = useState(announcement?.is_new ?? false);
  const [isPublished, setIsPublished] = useState(
    announcement?.is_published ?? false
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [highlighted, setHighlighted] = useState<AnnouncementFocusField | null>(
    focusField ?? null
  );

  useEffect(() => {
    if (!focusField) return;
    const timer = setTimeout(() => {
      const target =
        focusField === "title"
          ? titleRef.current
          : focusField === "date"
          ? dateRef.current
          : descRef.current;
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      target?.focus({ preventScroll: true });
    }, 180);
    const clearTimer = setTimeout(() => setHighlighted(null), 1600);
    return () => {
      clearTimeout(timer);
      clearTimeout(clearTimer);
    };
  }, [focusField]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savePhase === "loading") return;

    const errs: Record<string, string> = {};
    if (title.trim().length < 2)
      errs.title = "Enter an announcement title (min 2 chars).";
    if (!announcedDate) errs.announcedDate = "Select a date.";
    if (description.trim().length < 5)
      errs.description = "Description must be at least 5 characters.";

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const resolvedTeamId =
      teamChoice && teamChoice !== "__general__" ? teamChoice : null;

    await onSave({
      id: announcement?.id,
      title: title.trim(),
      announced_date: announcedDate,
      description: description.trim(),
      is_new: isNew,
      team_id: resolvedTeamId,
      ...(announcement?.display_order
        ? { display_order: announcement.display_order }
        : {}),
      is_published: isPublished,
    });
  };

  return (
    <DrawerShell
      title={announcement ? "Edit Announcement" : "New Announcement"}
      subtitle={
        announcement
          ? "Update notice details, badge, or publishing status."
          : "Post a community announcement or notice."
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="space-y-4">
          <h3 className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
            Basic Information
          </h3>

          <div
            className={`rounded-xl transition-all ${
              highlighted === "title" ? "cms-invalid-shimmer p-1 -m-1" : ""
            }`}
          >
            <label
              htmlFor="ann-title"
              className="block text-xs font-medium text-on-surface mb-1.5"
            >
              Announcement Title <span className="text-red-700">*</span>
            </label>
            <input
              ref={titleRef}
              id="ann-title"
              type="text"
              maxLength={180}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrors((p) => ({ ...p, title: "" }));
              }}
              placeholder="e.g. Pala Youth Convention: registrations open"
              className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                errors.title ? "border-red-700/70" : "border-primary/25"
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-700">{errors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              className={`rounded-xl transition-all ${
                highlighted === "date" ? "cms-invalid-shimmer p-1 -m-1" : ""
              }`}
            >
              <label
                htmlFor="ann-date"
                className="block text-xs font-medium text-on-surface mb-1.5"
              >
                Date <span className="text-red-700">*</span>
              </label>
              <input
                ref={dateRef}
                id="ann-date"
                type="date"
                value={announcedDate}
                onChange={(e) => setAnnouncedDate(e.target.value)}
                className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                  errors.announcedDate ? "border-red-700/70" : "border-primary/25"
                }`}
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-on-surface mb-1.5">
                Team (Optional)
              </span>
              <OriginTeamSelector
                value={teamChoice}
                allowedTeams={allowedTeams}
                isSuperAdmin={isSuperAdmin}
                onChange={setTeamChoice}
              />
            </div>
          </div>
        </section>

        <section
          className={`space-y-2 border-t border-primary/10 pt-5 rounded-xl ${
            highlighted === "description" ? "cms-invalid-shimmer p-1 -m-1" : ""
          }`}
        >
          <h3 className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
            Content
          </h3>
          <label
            htmlFor="ann-desc"
            className="block text-xs font-medium text-on-surface mb-1"
          >
            Description <span className="text-red-700">*</span>
          </label>
          <textarea
            ref={descRef}
            id="ann-desc"
            rows={4}
            maxLength={1500}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setErrors((p) => ({ ...p, description: "" }));
            }}
            placeholder="Share the key details, dates, or registration note…"
            className={`w-full rounded-xl border bg-white p-3.5 text-base sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/25 ${
              errors.description ? "border-red-700/70" : "border-primary/25"
            }`}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-700">{errors.description}</p>
          )}
        </section>

        <section className="space-y-3 border-t border-primary/10 pt-5">
          {/* Mark as New Checkbox with micro-confetti */}
          <label className="flex items-center gap-3 rounded-xl border border-primary/18 bg-[#FAF7F2]/60 p-3.5 cursor-pointer hover:border-primary/30 transition-colors">
            <motion.input
              type="checkbox"
              checked={isNew}
              whileTap={prefersReduced ? undefined : { scale: 0.85 }}
              onChange={(e) => {
                const next = e.target.checked;
                setIsNew(next);
                if (next && !prefersReduced) {
                  emitCrudParticles(
                    "create",
                    snapshotElementCenter(e.currentTarget)
                  );
                }
              }}
              className="h-4 w-4 accent-primary"
            />
            <div>
              <p className="text-xs font-semibold text-on-surface">
                Mark as NEW
              </p>
              <p className="text-[11px] text-on-surface-muted">
                Display a subtle NEW indicator beside this announcement.
              </p>
            </div>
          </label>

          <SquashSwitch
            label="Published"
            description={
              isPublished
                ? "Visible to visitors on the website."
                : "Saved as a draft until published."
            }
            checked={isPublished}
            onChange={setIsPublished}
          />

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-primary/20 bg-white px-4 text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
            >
              Cancel
            </button>
            <MagneticSaveButton
              phase={savePhase}
              idleLabel={
                announcement ? "Update Announcement" : "Create Announcement"
              }
            />
          </div>
        </section>
      </form>
    </DrawerShell>
  );
}

export function DrawerOverlayPresence({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AnimatePresence>{children}</AnimatePresence>;
}
