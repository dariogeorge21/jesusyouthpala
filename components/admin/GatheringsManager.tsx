"use client";

import { AnimatePresence } from "motion/react";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteGatheringAction,
  upsertGatheringAction,
} from "@/app/(admin)/actions";
import {
  CmsFeedbackBanner,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import {
  GatheringWizard,
  type GatheringGroupOption,
  type GatheringMemberOption,
  type GatheringSubmitPayload,
} from "@/components/admin/gatherings/GatheringWizard";
import { ScheduledGatheringCard } from "@/components/admin/gatherings/ScheduledGatheringCard";
import {
  emitCrudParticles,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import type { GatheringRecord, TeamRecord } from "@/lib/cms/types";

export function GatheringsManager({
  initialGatherings,
  allowedTeams,
  teamGroups,
  teamMembers,
  isSuperAdmin = false,
}: {
  initialGatherings: GatheringRecord[];
  allowedTeams: Pick<TeamRecord, "id" | "name">[];
  teamGroups: GatheringGroupOption[];
  teamMembers: GatheringMemberOption[];
  isSuperAdmin?: boolean;
}) {
  const router = useRouter();
  const [wizardMode, setWizardMode] = useState<"closed" | "create" | "edit">(
    "closed"
  );
  const [editingGathering, setEditingGathering] =
    useState<GatheringRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [retryAction, setRetryAction] = useState<(() => Promise<void>) | null>(
    null
  );
  const [, startTransition] = useTransition();

  const wizardHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const [optimisticGatherings, applyOptimisticGathering] = useOptimistic(
    initialGatherings,
    (
      state: GatheringRecord[],
      action:
        | { type: "upsert"; gathering: GatheringRecord }
        | { type: "delete"; id: string }
    ) => {
      if (action.type === "delete") {
        return state.filter((g) => g.id !== action.id);
      }
      const exists = state.some((g) => g.id === action.gathering.id);
      return exists
        ? state.map((g) => (g.id === action.gathering.id ? action.gathering : g))
        : [action.gathering, ...state];
    }
  );

  const scrollToWizardHeading = () => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      wizardHeadingRef.current?.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
      wizardHeadingRef.current?.focus({ preventScroll: true });
    }, 60);
  };

  const openCreateWizard = () => {
    setFeedback(null);
    setEditingGathering(null);
    setWizardMode("create");
    scrollToWizardHeading();
  };

  const openEditWizard = (g: GatheringRecord) => {
    setFeedback(null);
    setEditingGathering(g);
    setWizardMode("edit");
    scrollToWizardHeading();
  };

  const closeWizard = () => {
    setWizardMode("closed");
    setEditingGathering(null);
  };

  const submitGathering = async (
    payload: GatheringSubmitPayload,
    origin: ParticleOriginSnapshot | null
  ) => {
    setSaving(true);
    setFeedback(null);
    setRetryAction(null);
    const wasEditing = Boolean(payload.id);

    const optimisticRow: GatheringRecord = {
      id: payload.id ?? `opt-gath-${payload.title}`,
      title: payload.title,
      recurrence_type: payload.recurrence_type,
      day_of_week: payload.day_of_week,
      specific_date: payload.specific_date,
      from_time: payload.from_time,
      to_time: payload.to_time,
      location_name: payload.location_name,
      directions_query: null,
      team_id: payload.team_id,
      team_name:
        allowedTeams.find((t) => t.id === payload.team_id)?.name ?? null,
      team_slug: null,
      group_id: payload.group_id,
      group_name:
        teamGroups.find((g) => g.id === payload.group_id)?.name ?? null,
      conducted_by: payload.conducted_by,
      contact_person_name: payload.contact_person_name,
      contact_phone: payload.contact_phone,
      special_note: payload.special_note,
      cancelled_note: payload.cancelled_note,
      is_featured: payload.is_featured,
      is_published: payload.is_published,
    };

    startTransition(async () => {
      applyOptimisticGathering({ type: "upsert", gathering: optimisticRow });
      const res = await upsertGatheringAction(payload);
      setSaving(false);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => submitGathering(payload, origin));
        return;
      }

      setFeedback({
        type: "ok",
        text: wasEditing ? "Gathering updated." : "Gathering created.",
      });
      emitCrudParticles(wasEditing ? "update" : "create", origin);
      closeWizard();
      router.refresh();
    });
  };

  const runDeleteGathering = async (
    id: string,
    title: string,
    origin: ParticleOriginSnapshot | null
  ) => {
    setFeedback(null);
    setRetryAction(null);
    startTransition(async () => {
      applyOptimisticGathering({ type: "delete", id });
      const res = await deleteGatheringAction(id);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => runDeleteGathering(id, title, origin));
        return;
      }
      if (editingGathering?.id === id) {
        closeWizard();
      }
      setFeedback({ type: "ok", text: `Deleted "${title}".` });
      emitCrudParticles("delete", origin);
      router.refresh();
    });
  };

  return (
    <div className="space-y-8">
      {/* Page Heading & Bounded Create Entry Point */}
      <div className="rounded-xl border border-primary/20 bg-white/95 p-6 sm:p-7 shadow-[0_6px_20px_-14px_rgba(111,78,55,0.2)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
              Gathering Calendar
            </span>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl text-on-surface">
              Manage Gatherings
            </h1>
            <p className="mt-1 text-sm text-on-surface-muted">
              Schedule recurring fellowships and one-time zonal or ministry
              gatherings with clear timings and team contacts.
            </p>
          </div>

          {wizardMode === "closed" && (
            <button
              type="button"
              onClick={openCreateWizard}
              className="cms-btn-press rounded-lg bg-primary px-5 py-3 font-label text-xs uppercase tracking-wider text-on-primary shadow-[0_4px_12px_-4px_rgba(111,78,55,0.45)] hover:bg-primary/90 cursor-pointer"
            >
              + Create Gathering
            </button>
          )}
        </div>

        <CmsFeedbackBanner
          feedback={feedback}
          onRetry={retryAction}
          onDismiss={() => setFeedback(null)}
        />
      </div>

      {/* Multi-Step Create / Edit Wizard */}
      {wizardMode !== "closed" && (
        <GatheringWizard
          key={
            wizardMode === "edit" && editingGathering
              ? `edit-${editingGathering.id}`
              : "create-new"
          }
          mode={wizardMode}
          initialGathering={editingGathering}
          allowedTeams={allowedTeams}
          teamGroups={teamGroups}
          teamMembers={teamMembers}
          isSuperAdmin={isSuperAdmin}
          saving={saving}
          onCancel={closeWizard}
          onSubmit={submitGathering}
          headingRef={wizardHeadingRef}
        />
      )}

      {/* Scheduled Gatherings — Single-Column Vertically Stacked List */}
      <section aria-label="Scheduled Gatherings" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="font-display text-xl text-on-surface">
              Scheduled Gatherings ({optimisticGatherings.length})
            </h2>
            <p className="text-xs text-on-surface-muted">
              All upcoming and recurring fellowships ordered by start time.
            </p>
          </div>
        </div>

        {optimisticGatherings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-primary/25 bg-white/80 p-10 text-center">
            <p className="font-display text-lg text-on-surface">
              No gatherings scheduled yet
            </p>
            <p className="mt-1 text-sm text-on-surface-muted">
              Create your first weekly or one-time gathering to publish it on
              the calendar.
            </p>
            {wizardMode === "closed" && (
              <button
                type="button"
                onClick={openCreateWizard}
                className="cms-btn-press mt-5 rounded-lg bg-primary px-5 py-2.5 font-label text-xs uppercase tracking-wider text-on-primary hover:bg-primary/90 cursor-pointer"
              >
                Create Gathering
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {optimisticGatherings.map((g) => (
                <ScheduledGatheringCard
                  key={g.id}
                  gathering={g}
                  onEdit={openEditWizard}
                  onDelete={runDeleteGathering}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
}
