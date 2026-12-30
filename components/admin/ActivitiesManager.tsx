"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteActivityAction,
  deleteAnnouncementAction,
  reorderActivityAction,
  reorderAnnouncementAction,
  toggleActivityPublishedAction,
  toggleAnnouncementPublishedAction,
  upsertActivityAction,
  upsertAnnouncementAction,
} from "@/app/(admin)/actions";
import {
  CmsFeedbackBanner,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import {
  ActivityFormDrawer,
  AnnouncementFormDrawer,
  DrawerOverlayPresence,
  type ActivityFocusField,
  type ActivitySavePayload,
  type AnnouncementFocusField,
  type AnnouncementSavePayload,
} from "@/components/admin/activities/ActivityAnnouncementDrawers";
import {
  ActivityListCard,
  AnnouncementListCard,
} from "@/components/admin/activities/EntryCards";
import type { SaveButtonPhase } from "@/components/admin/gallery/GalleryMotionPrimitives";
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
  ActivityRecord,
  AnnouncementRecord,
  TeamRecord,
} from "@/lib/cms/types";

type OrderedActivity = ActivityRecord & { display_order: number };
type OrderedAnnouncement = AnnouncementRecord & { display_order: number };

function withActivityOrder(list: ActivityRecord[]): OrderedActivity[] {
  return list.map((item, idx) => ({
    ...item,
    display_order: item.display_order ?? idx + 1,
  }));
}

function withAnnouncementOrder(
  list: AnnouncementRecord[]
): OrderedAnnouncement[] {
  return list.map((item, idx) => ({
    ...item,
    display_order: item.display_order ?? idx + 1,
  }));
}

export function ActivitiesManager({
  initialActivities,
  initialAnnouncements,
  allowedTeams,
  canReadActivities = true,
  canCreateActivities = true,
  canReadAnnouncements = true,
  canCreateAnnouncements = true,
  isSuperAdmin = false,
}: {
  initialActivities: ActivityRecord[];
  initialAnnouncements: AnnouncementRecord[];
  allowedTeams: Pick<TeamRecord, "id" | "name">[];
  canReadActivities?: boolean;
  canCreateActivities?: boolean;
  canReadAnnouncements?: boolean;
  canCreateAnnouncements?: boolean;
  isSuperAdmin?: boolean;
}) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [tab, setTab] = useState<"activities" | "announcements">(
    canReadActivities ? "activities" : "announcements"
  );

  // Drawers start CLOSED (default selected item = null)
  const [actDrawerOpen, setActDrawerOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ActivityRecord | null>(
    null
  );
  const [actFocusField, setActFocusField] = useState<ActivityFocusField | null>(
    null
  );

  const [annDrawerOpen, setAnnDrawerOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] =
    useState<AnnouncementRecord | null>(null);
  const [annFocusField, setAnnFocusField] =
    useState<AnnouncementFocusField | null>(null);

  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [headerMenuOrigin, setHeaderMenuOrigin] = useState("top right");
  const headerMenuRef = useRef<HTMLDivElement | null>(null);

  const [savePhase, setSavePhase] = useState<SaveButtonPhase>("idle");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [retryAction, setRetryAction] = useState<(() => Promise<void>) | null>(
    null
  );
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!headerMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!headerMenuRef.current?.contains(e.target as Node)) {
        setHeaderMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setHeaderMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [headerMenuOpen]);

  const [optimisticActivities, applyOptimisticActivity] = useOptimistic(
    withActivityOrder(initialActivities),
    (
      state: OrderedActivity[],
      action:
        | { type: "upsert"; activity: OrderedActivity }
        | { type: "reorder"; id: string; targetOrder: number }
        | { type: "toggle_published"; id: string; isPublished: boolean }
        | { type: "delete"; id: string }
    ) => {
      if (action.type === "delete") {
        return applyDeleteOrder(state, action.id);
      }
      if (action.type === "toggle_published") {
        return state.map((a) =>
          a.id === action.id ? { ...a, is_published: action.isPublished } : a
        );
      }
      if (action.type === "reorder") {
        const target = state.find((a) => a.id === action.id);
        if (!target) return state;
        return applyMoveOrder(state, target, action.targetOrder);
      }
      const exists = state.some((a) => a.id === action.activity.id);
      return exists
        ? applyMoveOrder(state, action.activity, action.activity.display_order)
        : applyInsertOrder(
            state,
            action.activity,
            action.activity.display_order
          );
    }
  );

  const [optimisticAnnouncements, applyOptimisticAnnouncement] = useOptimistic(
    withAnnouncementOrder(initialAnnouncements),
    (
      state: OrderedAnnouncement[],
      action:
        | { type: "upsert"; announcement: OrderedAnnouncement }
        | { type: "reorder"; id: string; targetOrder: number }
        | { type: "toggle_published"; id: string; isPublished: boolean }
        | { type: "delete"; id: string }
    ) => {
      if (action.type === "delete") {
        return applyDeleteOrder(state, action.id);
      }
      if (action.type === "toggle_published") {
        return state.map((a) =>
          a.id === action.id ? { ...a, is_published: action.isPublished } : a
        );
      }
      if (action.type === "reorder") {
        const target = state.find((a) => a.id === action.id);
        if (!target) return state;
        return applyMoveOrder(state, target, action.targetOrder);
      }
      const exists = state.some((a) => a.id === action.announcement.id);
      return exists
        ? applyMoveOrder(
            state,
            action.announcement,
            action.announcement.display_order
          )
        : applyInsertOrder(
            state,
            action.announcement,
            action.announcement.display_order
          );
    }
  );

  const openCreateActivity = () => {
    setEditingActivity(null);
    setActFocusField("title");
    setSavePhase("idle");
    setActDrawerOpen(true);
  };

  const openEditActivity = (
    act: ActivityRecord,
    focus: ActivityFocusField = "title"
  ) => {
    setEditingActivity(act);
    setActFocusField(focus);
    setSavePhase("idle");
    setActDrawerOpen(true);
  };

  const openCreateAnnouncement = () => {
    setEditingAnnouncement(null);
    setAnnFocusField("title");
    setSavePhase("idle");
    setAnnDrawerOpen(true);
  };

  const openEditAnnouncement = (
    ann: AnnouncementRecord,
    focus: AnnouncementFocusField = "title"
  ) => {
    setEditingAnnouncement(ann);
    setAnnFocusField(focus);
    setSavePhase("idle");
    setAnnDrawerOpen(true);
  };

  const handleSaveActivity = async (
    payload: ActivitySavePayload,
    previewUrl: string | null
  ) => {
    setSavePhase("loading");
    setFeedback(null);
    setRetryAction(null);
    const wasEditing = Boolean(payload.id);

    const optimisticRow: OrderedActivity = {
      id: payload.id ?? `opt-act-${optimisticActivities.length + 1}`,
      slug: payload.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: payload.title,
      activity_date: payload.activity_date,
      cover_image_id: payload.cover_image_id,
      image_url: previewUrl ?? "/images/carol-night.jpg",
      image_alt: payload.image_alt,
      summary: payload.summary,
      description: payload.description,
      team_id: payload.team_id,
      team_name:
        allowedTeams.find((t) => t.id === payload.team_id)?.name ?? null,
      display_order: payload.display_order ?? optimisticActivities.length + 1,
      is_published: payload.is_published,
    };

    startTransition(async () => {
      applyOptimisticActivity({ type: "upsert", activity: optimisticRow });
      const res = await upsertActivityAction(payload);
      if (!res.ok) {
        setSavePhase("error");
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => handleSaveActivity(payload, previewUrl));
        setTimeout(() => setSavePhase("idle"), 1500);
        return;
      }

      setSavePhase("success");
      setFeedback({
        type: "ok",
        text: wasEditing ? "Activity updated." : "Activity created.",
      });
      setTimeout(() => {
        setSavePhase("idle");
        setActDrawerOpen(false);
        setEditingActivity(null);
      }, 500);
      router.refresh();
    });
  };

  const handleSaveAnnouncement = async (payload: AnnouncementSavePayload) => {
    setSavePhase("loading");
    setFeedback(null);
    setRetryAction(null);
    const wasEditing = Boolean(payload.id);

    const optimisticRow: OrderedAnnouncement = {
      id: payload.id ?? `opt-ann-${optimisticAnnouncements.length + 1}`,
      title: payload.title,
      announced_date: payload.announced_date,
      description: payload.description,
      is_new: payload.is_new,
      team_id: payload.team_id,
      team_name:
        allowedTeams.find((t) => t.id === payload.team_id)?.name ?? null,
      display_order:
        payload.display_order ?? optimisticAnnouncements.length + 1,
      is_published: payload.is_published,
    };

    startTransition(async () => {
      applyOptimisticAnnouncement({
        type: "upsert",
        announcement: optimisticRow,
      });
      const res = await upsertAnnouncementAction(payload);
      if (!res.ok) {
        setSavePhase("error");
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => handleSaveAnnouncement(payload));
        setTimeout(() => setSavePhase("idle"), 1500);
        return;
      }

      setSavePhase("success");
      setFeedback({
        type: "ok",
        text: wasEditing ? "Announcement updated." : "Announcement created.",
      });
      setTimeout(() => {
        setSavePhase("idle");
        setAnnDrawerOpen(false);
        setEditingAnnouncement(null);
      }, 500);
      router.refresh();
    });
  };

  const handleReorderActivity = (id: string, targetOrder: number) => {
    if (reordering) return;
    const clamped = Math.max(
      1,
      Math.min(optimisticActivities.length, targetOrder)
    );
    const current = optimisticActivities.find((a) => a.id === id);
    if (!current || current.display_order === clamped) return;

    setReordering(true);
    setFeedback(null);
    startTransition(async () => {
      applyOptimisticActivity({ type: "reorder", id, targetOrder: clamped });
      const res = await reorderActivityAction(id, clamped);
      setReordering(false);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        router.refresh();
        return;
      }
      setFeedback({ type: "ok", text: "Activity order updated." });
      router.refresh();
    });
  };

  const handleReorderAnnouncement = (id: string, targetOrder: number) => {
    if (reordering) return;
    const clamped = Math.max(
      1,
      Math.min(optimisticAnnouncements.length, targetOrder)
    );
    const current = optimisticAnnouncements.find((a) => a.id === id);
    if (!current || current.display_order === clamped) return;

    setReordering(true);
    setFeedback(null);
    startTransition(async () => {
      applyOptimisticAnnouncement({
        type: "reorder",
        id,
        targetOrder: clamped,
      });
      const res = await reorderAnnouncementAction(id, clamped);
      setReordering(false);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        router.refresh();
        return;
      }
      setFeedback({ type: "ok", text: "Announcement order updated." });
      router.refresh();
    });
  };

  const handleToggleActivityPublished = (act: ActivityRecord) => {
    const next = !act.is_published;
    setFeedback(null);
    startTransition(async () => {
      applyOptimisticActivity({
        type: "toggle_published",
        id: act.id,
        isPublished: next,
      });
      const res = await toggleActivityPublishedAction(act.id, next);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        router.refresh();
        return;
      }
      setFeedback({
        type: "ok",
        text: next ? `Published "${act.title}".` : `Moved "${act.title}" to drafts.`,
      });
      router.refresh();
    });
  };

  const handleToggleAnnouncementPublished = (ann: AnnouncementRecord) => {
    const next = !ann.is_published;
    setFeedback(null);
    startTransition(async () => {
      applyOptimisticAnnouncement({
        type: "toggle_published",
        id: ann.id,
        isPublished: next,
      });
      const res = await toggleAnnouncementPublishedAction(ann.id, next);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        router.refresh();
        return;
      }
      setFeedback({
        type: "ok",
        text: next ? `Published "${ann.title}".` : `Moved "${ann.title}" to drafts.`,
      });
      router.refresh();
    });
  };

  const handleDeleteActivity = (
    act: ActivityRecord,
    origin: ParticleOriginSnapshot | null
  ) => {
    setFeedback(null);
    setRetryAction(null);
    startTransition(async () => {
      applyOptimisticActivity({ type: "delete", id: act.id });
      const res = await deleteActivityAction(act.id);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => async () => handleDeleteActivity(act, origin));
        return;
      }
      setFeedback({ type: "ok", text: `Deleted "${act.title}".` });
      emitCrudParticles("delete", origin);
      router.refresh();
    });
  };

  const handleDeleteAnnouncement = (
    ann: AnnouncementRecord,
    origin: ParticleOriginSnapshot | null
  ) => {
    setFeedback(null);
    setRetryAction(null);
    startTransition(async () => {
      applyOptimisticAnnouncement({ type: "delete", id: ann.id });
      const res = await deleteAnnouncementAction(ann.id);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => async () => handleDeleteAnnouncement(ann, origin));
        return;
      }
      setFeedback({ type: "ok", text: `Deleted "${ann.title}".` });
      emitCrudParticles("delete", origin);
      router.refresh();
    });
  };

  const activeCanCreate =
    tab === "activities" ? canCreateActivities : canCreateAnnouncements;

  return (
    <div className="space-y-6 overflow-x-clip">
      {/* Unified Header */}
      <header className="rounded-2xl border border-primary/15 bg-white/95 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl text-on-surface">
              Activities &amp; Announcements
            </h1>
            <p className="mt-1 text-sm text-on-surface-muted">
              Manage story highlights, community notices, and display order.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:shrink-0">
            {activeCanCreate && (
              <button
                type="button"
                onClick={
                  tab === "activities"
                    ? openCreateActivity
                    : openCreateAnnouncement
                }
                className="cms-btn-press inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 text-xs font-medium uppercase tracking-wider text-on-primary shadow-xs hover:bg-primary/90 cursor-pointer"
              >
                {tab === "activities" ? "+ Add Activity" : "+ Add Announcement"}
              </button>
            )}

            <div ref={headerMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={headerMenuOpen}
                aria-label="More management actions"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const nearBottom = window.innerHeight - rect.bottom < 160;
                  setHeaderMenuOrigin(nearBottom ? "bottom right" : "top right");
                  setHeaderMenuOpen((o) => !o);
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-white text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer"
              >
                ⋯
              </button>

              <AnimatePresence>
                {headerMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      prefersReduced
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.94 }
                    }
                    transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: headerMenuOrigin }}
                    className="absolute right-0 z-40 mt-1.5 w-48 rounded-xl border border-primary/20 bg-white p-1 shadow-lg"
                  >
                    {canCreateActivities && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          setTab("activities");
                          openCreateActivity();
                        }}
                        className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
                      >
                        New activity
                      </button>
                    )}
                    {canCreateAnnouncements && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          setTab("announcements");
                          openCreateAnnouncement();
                        }}
                        className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
                      >
                        New announcement
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setHeaderMenuOpen(false);
                        router.refresh();
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
                    >
                      Refresh list
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Tab Pill Glide Switcher */}
        <div
          role="tablist"
          aria-label="Activities and Announcements tabs"
          className="inline-flex w-full sm:w-auto rounded-xl border border-primary/18 bg-[#FAF7F2] p-1 gap-1"
        >
          {canReadActivities && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "activities"}
              onClick={() => {
                setTab("activities");
                setFeedback(null);
              }}
              className={`relative flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                tab === "activities"
                  ? "text-on-primary"
                  : "text-on-surface-muted hover:text-on-surface"
              }`}
            >
              {tab === "activities" && (
                <motion.span
                  layoutId="act-ann-tab-pill"
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 32 }
                  }
                  className="absolute inset-0 rounded-lg bg-primary shadow-xs"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <span>Activities</span>
                <span className="tabular-nums opacity-80">
                  ({optimisticActivities.length})
                </span>
              </span>
            </button>
          )}
          {canReadAnnouncements && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "announcements"}
              onClick={() => {
                setTab("announcements");
                setFeedback(null);
              }}
              className={`relative flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                tab === "announcements"
                  ? "text-on-primary"
                  : "text-on-surface-muted hover:text-on-surface"
              }`}
            >
              {tab === "announcements" && (
                <motion.span
                  layoutId="act-ann-tab-pill"
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 32 }
                  }
                  className="absolute inset-0 rounded-lg bg-primary shadow-xs"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <span>Announcements</span>
                <span className="tabular-nums opacity-80">
                  ({optimisticAnnouncements.length})
                </span>
              </span>
            </button>
          )}
        </div>

        <CmsFeedbackBanner
          feedback={feedback}
          onRetry={retryAction}
          onDismiss={() => setFeedback(null)}
        />
      </header>

      {/* Read-only notice */}
      {!activeCanCreate && (
        <div className="rounded-xl border border-primary/20 bg-warm-sand/45 px-4 py-3 text-xs text-on-surface-muted">
          Read-only access: you can view{" "}
          {tab === "activities" ? "activities" : "announcements"}, while
          creating or editing requires Create permission from the Council Super
          Admin.
        </div>
      )}

      {/* Main List Workspace */}
      {tab === "activities" ? (
        <section aria-label="Activities list" className="space-y-3">
          {optimisticActivities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-primary/25 bg-white/85 p-12 text-center">
              <h2 className="font-display text-xl text-on-surface">
                No activities yet
              </h2>
              <p className="mt-1 text-sm text-on-surface-muted max-w-md mx-auto">
                Publish stories and highlights from recent fellowships and
                ministry events.
              </p>
              {canCreateActivities && (
                <button
                  type="button"
                  onClick={openCreateActivity}
                  className="cms-btn-press mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-xs font-medium uppercase tracking-wider text-on-primary hover:bg-primary/90 cursor-pointer"
                >
                  + Add Activity
                </button>
              )}
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {optimisticActivities.map((act, idx) => (
                <ActivityListCard
                  key={act.id}
                  activity={act}
                  index={idx}
                  total={optimisticActivities.length}
                  canEdit={canCreateActivities}
                  isDragging={draggingId === act.id}
                  isReordering={reordering}
                  onDragStart={(id) => setDraggingId(id)}
                  onDrop={(targetId) => {
                    if (draggingId && draggingId !== targetId) {
                      const target = optimisticActivities.find(
                        (a) => a.id === targetId
                      );
                      if (target) {
                        handleReorderActivity(draggingId, target.display_order);
                      }
                    }
                    setDraggingId(null);
                  }}
                  onDragEnd={() => setDraggingId(null)}
                  onMove={handleReorderActivity}
                  onEdit={openEditActivity}
                  onTogglePublished={handleToggleActivityPublished}
                  onDelete={handleDeleteActivity}
                />
              ))}
            </AnimatePresence>
          )}
        </section>
      ) : (
        <section aria-label="Announcements list" className="space-y-3">
          {optimisticAnnouncements.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-primary/25 bg-white/85 p-12 text-center">
              <h2 className="font-display text-xl text-on-surface">
                No announcements yet
              </h2>
              <p className="mt-1 text-sm text-on-surface-muted max-w-md mx-auto">
                Keep the community updated with upcoming registrations, notices,
                and reminders.
              </p>
              {canCreateAnnouncements && (
                <button
                  type="button"
                  onClick={openCreateAnnouncement}
                  className="cms-btn-press mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-xs font-medium uppercase tracking-wider text-on-primary hover:bg-primary/90 cursor-pointer"
                >
                  + Add Announcement
                </button>
              )}
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {optimisticAnnouncements.map((ann, idx) => (
                <AnnouncementListCard
                  key={ann.id}
                  announcement={ann}
                  index={idx}
                  total={optimisticAnnouncements.length}
                  canEdit={canCreateAnnouncements}
                  isDragging={draggingId === ann.id}
                  isReordering={reordering}
                  onDragStart={(id) => setDraggingId(id)}
                  onDrop={(targetId) => {
                    if (draggingId && draggingId !== targetId) {
                      const target = optimisticAnnouncements.find(
                        (a) => a.id === targetId
                      );
                      if (target) {
                        handleReorderAnnouncement(
                          draggingId,
                          target.display_order
                        );
                      }
                    }
                    setDraggingId(null);
                  }}
                  onDragEnd={() => setDraggingId(null)}
                  onMove={handleReorderAnnouncement}
                  onEdit={openEditAnnouncement}
                  onTogglePublished={handleToggleAnnouncementPublished}
                  onDelete={handleDeleteAnnouncement}
                />
              ))}
            </AnimatePresence>
          )}
        </section>
      )}

      {/* Slide-Over Drawers */}
      <DrawerOverlayPresence>
        {actDrawerOpen && (
          <ActivityFormDrawer
            key={editingActivity?.id ?? "new-activity"}
            activity={editingActivity}
            allowedTeams={allowedTeams}
            isSuperAdmin={isSuperAdmin}
            focusField={actFocusField}
            savePhase={savePhase}
            onClose={() => {
              setActDrawerOpen(false);
              setEditingActivity(null);
            }}
            onSave={handleSaveActivity}
          />
        )}
      </DrawerOverlayPresence>

      <DrawerOverlayPresence>
        {annDrawerOpen && (
          <AnnouncementFormDrawer
            key={editingAnnouncement?.id ?? "new-announcement"}
            announcement={editingAnnouncement}
            allowedTeams={allowedTeams}
            isSuperAdmin={isSuperAdmin}
            focusField={annFocusField}
            savePhase={savePhase}
            onClose={() => {
              setAnnDrawerOpen(false);
              setEditingAnnouncement(null);
            }}
            onSave={handleSaveAnnouncement}
          />
        )}
      </DrawerOverlayPresence>
    </div>
  );
}
