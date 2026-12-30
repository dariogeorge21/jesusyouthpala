"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  cleanupOrphanedMediaAction,
  deleteTeamAction,
  reorderTeamAction,
  upsertTeamAction,
} from "@/app/(admin)/actions";
import { SilkReorderGrid } from "@/components/admin/SilkReorderGrid";
import {
  CmsActionButton,
  CmsFeedbackBanner,
  HoldConfirmButton,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import {
  R2ImageUploader,
  type R2ImageUploaderHandle,
} from "@/components/admin/R2ImageUploader";
import {
  emitCrudParticles,
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import {
  applyDeleteOrder,
  applyInsertOrder,
  applyMoveOrder,
} from "@/lib/cms/ordering";
import {
  getOfficialMinistryByKey,
  getOfficialMinistryLabel,
  inferOfficialMinistry,
  OFFICIAL_MINISTRIES,
  type OfficialMinistryKey,
} from "@/lib/cms/ministries";
import type { TeamRecord, TeamType } from "@/lib/cms/types";
import { TEAM_FORM_RULES } from "@/lib/cms/validation";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

const SURFACE_TINT_OPTIONS = [
  {
    value: "glass-tint-1",
    label: "Warm Sand",
    purpose:
      "Warm earthy gradient — ideal for Zonal Council, Intercession, and foundational teams.",
  },
  {
    value: "glass-tint-2",
    label: "Platinum Mist",
    purpose:
      "Crisp neutral stone wash — ideal for Campus, Professionals, and active fellowship teams.",
  },
  {
    value: "glass-tint-4",
    label: "Soft Ivory",
    purpose:
      "Light cream-lavender tint — ideal for Parish, Teens, Kids, and family care ministries.",
  },
  {
    value: "glass-tint-5",
    label: "Pale Lavender",
    purpose:
      "Gentle violet-platinum sheen — ideal for Music, Arts, Media, Audio-Visual, and Mission.",
  },
] as const;

type TouchedField =
  | "name"
  | "displayOrder"
  | "officialMinistry"
  | "coordinatorName"
  | "coordinatorPhone"
  | "description";

function validateTeamFields(values: {
  teamType: TeamType;
  officialMinistry: OfficialMinistryKey | "";
  name: string;
  displayOrder: number;
  coordinatorName: string;
  coordinatorPhone: string;
  description: string;
}): Partial<Record<TouchedField, string>> {
  const errors: Partial<Record<TouchedField, string>> = {};

  if (values.teamType === "ministry" && !values.officialMinistry) {
    errors.officialMinistry =
      "Select an available official ministry (or remove an unused existing one).";
  }

  const trimmedName = values.name.trim();
  if (trimmedName.length < TEAM_FORM_RULES.name.min) {
    errors.name = `Team name must be at least ${TEAM_FORM_RULES.name.min} characters.`;
  } else if (trimmedName.length > TEAM_FORM_RULES.name.max) {
    errors.name = `Team name cannot exceed ${TEAM_FORM_RULES.name.max} characters.`;
  } else if (!TEAM_FORM_RULES.name.regex.test(trimmedName)) {
    errors.name =
      "Use letters, numbers, spaces, and basic punctuation (& . , ' - ( )).";
  }

  if (
    !Number.isInteger(values.displayOrder) ||
    values.displayOrder < TEAM_FORM_RULES.displayOrder.min ||
    values.displayOrder > TEAM_FORM_RULES.displayOrder.max
  ) {
    errors.displayOrder = `Team order must be between ${TEAM_FORM_RULES.displayOrder.min} and ${TEAM_FORM_RULES.displayOrder.max}.`;
  }

  const trimmedCoord = values.coordinatorName.trim();
  if (trimmedCoord.length < TEAM_FORM_RULES.coordinatorName.min) {
    errors.coordinatorName = `Coordinator name must be at least ${TEAM_FORM_RULES.coordinatorName.min} characters.`;
  } else if (trimmedCoord.length > TEAM_FORM_RULES.coordinatorName.max) {
    errors.coordinatorName = `Coordinator name cannot exceed ${TEAM_FORM_RULES.coordinatorName.max} characters.`;
  } else if (!TEAM_FORM_RULES.coordinatorName.regex.test(trimmedCoord)) {
    errors.coordinatorName =
      "Coordinator name may only use letters, spaces, and basic punctuation (. ' - ( )).";
  }

  const trimmedPhone = values.coordinatorPhone.trim();
  if (trimmedPhone.length < TEAM_FORM_RULES.coordinatorPhone.min) {
    errors.coordinatorPhone = "Enter coordinator phone number (at least 7 digits).";
  } else if (trimmedPhone.length > TEAM_FORM_RULES.coordinatorPhone.max) {
    errors.coordinatorPhone = `Phone number cannot exceed ${TEAM_FORM_RULES.coordinatorPhone.max} characters.`;
  } else if (!TEAM_FORM_RULES.coordinatorPhone.regex.test(trimmedPhone)) {
    errors.coordinatorPhone =
      "Enter a valid phone number (digits, spaces, +, -, parentheses).";
  }

  const trimmedDesc = values.description.trim();
  if (trimmedDesc.length < TEAM_FORM_RULES.description.min) {
    errors.description = `Description must be at least ${TEAM_FORM_RULES.description.min} characters.`;
  } else if (trimmedDesc.length > TEAM_FORM_RULES.description.max) {
    errors.description = `Description cannot exceed ${TEAM_FORM_RULES.description.max} characters.`;
  }

  return errors;
}

export function TeamsManager({ initialTeams }: { initialTeams: TeamRecord[] }) {
  const router = useRouter();
  const { prefersReducedMotion } = useMotionPrefs();
  const formRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const ministryMenuRef = useRef<HTMLDivElement | null>(null);
  const uploaderRef = useRef<R2ImageUploaderHandle | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [displayOrder, setDisplayOrder] = useState(initialTeams.length + 1);
  const [teamType, setTeamType] = useState<TeamType>("ministry");
  const [officialMinistry, setOfficialMinistry] = useState<
    OfficialMinistryKey | ""
  >("");
  const [ministryMenuOpen, setMinistryMenuOpen] = useState(false);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [coordinatorName, setCoordinatorName] = useState("");
  const [coordinatorPhone, setCoordinatorPhone] = useState("");
  const [coordinatorImageId, setCoordinatorImageId] = useState<string | null>(null);
  const [coordinatorImageUrl, setCoordinatorImageUrl] = useState<string | null>(
    null
  );
  const [tintClass, setTintClass] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [touched, setTouched] = useState<Partial<Record<TouchedField, boolean>>>(
    {}
  );
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [retryAction, setRetryAction] = useState<(() => Promise<void>) | null>(
    null
  );

  const [optimisticTeams, applyOptimisticTeam] = useOptimistic(
    initialTeams,
    (
      state: TeamRecord[],
      action:
        | { type: "upsert"; team: TeamRecord }
        | { type: "delete"; id: string }
    ) => {
      if (action.type === "delete") {
        return applyDeleteOrder(state, action.id);
      }
      const exists = state.some((t) => t.id === action.team.id);
      return exists
        ? applyMoveOrder(state, action.team, action.team.display_order)
        : applyInsertOrder(state, action.team, action.team.display_order);
    }
  );

  const takenMinistryKeys = useMemo(() => {
    const taken = new Set<OfficialMinistryKey>();
    for (const t of optimisticTeams) {
      if (editingId && t.id === editingId) continue;
      if (t.team_type !== "ministry") continue;
      const key =
        t.official_ministry ?? inferOfficialMinistry(t.slug, t.name);
      if (key) taken.add(key);
    }
    return taken;
  }, [optimisticTeams, editingId]);

  const firstAvailableMinistry = useMemo(
    () => OFFICIAL_MINISTRIES.find((m) => !takenMinistryKeys.has(m.key)) ?? null,
    [takenMinistryKeys]
  );

  useEffect(() => {
    if (!ministryMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        ministryMenuRef.current &&
        !ministryMenuRef.current.contains(e.target as Node)
      ) {
        setMinistryMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [ministryMenuOpen]);

  const validationErrors = useMemo(
    () =>
      validateTeamFields({
        teamType,
        officialMinistry,
        name,
        displayOrder,
        coordinatorName,
        coordinatorPhone,
        description,
      }),
    [
      teamType,
      officialMinistry,
      name,
      displayOrder,
      coordinatorName,
      coordinatorPhone,
      description,
    ]
  );

  const resetForm = (closePanel = false) => {
    setEditingId(null);
    setName("");
    setDisplayOrder(initialTeams.length + 1);
    setTeamType("ministry");
    setOfficialMinistry("");
    setMinistryMenuOpen(false);
    setDuplicateNotice(null);
    setDescription("");
    setCoordinatorName("");
    setCoordinatorPhone("");
    setCoordinatorImageId(null);
    setCoordinatorImageUrl(null);
    uploaderRef.current?.clearStaged();
    setTintClass(null);
    setIsActive(true);
    setTouched({});
    if (closePanel) setShowForm(false);
  };

  const runReorderTeam = (
    teamId: string,
    targetOrder: number,
    originEl?: HTMLElement | null
  ) => {
    const team = optimisticTeams.find((t) => t.id === teamId);
    if (!team) return;
    const clampedOrder = Math.max(
      1,
      Math.min(optimisticTeams.length, Math.floor(targetOrder))
    );
    if (clampedOrder === team.display_order) return;

    setReorderingId(teamId);
    setFeedback(null);
    setRetryAction(null);
    const originSnap = snapshotElementCenter(originEl ?? null);

    startTransition(async () => {
      applyOptimisticTeam({
        type: "upsert",
        team: { ...team, display_order: clampedOrder },
      });

      const res = await reorderTeamAction(teamId, clampedOrder);
      setReorderingId(null);

      if (!res.ok) {
        setFeedback({
          type: "err",
          text: res.error ?? "Unable to reorder team. Please try again.",
        });
        setRetryAction(() => async () => runReorderTeam(teamId, clampedOrder));
        router.refresh();
        return;
      }

      emitCrudParticles("update", originSnap);
      setFeedback({
        type: "ok",
        text: `Moved "${team.name}" to position #${String(clampedOrder).padStart(2, "0")}.`,
      });
      router.refresh();
    });
  };

  const scrollToForm = () => {
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      window.setTimeout(() => nameInputRef.current?.focus({ preventScroll: true }), 180);
    });
  };

  const openCreateForm = () => {
    resetForm(false);
    if (!firstAvailableMinistry) {
      setDuplicateNotice(
        `All ${OFFICIAL_MINISTRIES.length} official ministries already exist.`
      );
    }
    setFeedback(null);
    setShowForm(true);
    scrollToForm();
  };

  const startEdit = (team: TeamRecord) => {
    const resolvedMinistry =
      team.team_type === "ministry"
        ? (team.official_ministry ??
            inferOfficialMinistry(team.slug, team.name) ??
            "")
        : "";
    setEditingId(team.id);
    setName(team.name);
    setDisplayOrder(team.display_order);
    setTeamType(team.team_type === "council" ? "council" : "ministry");
    setOfficialMinistry(resolvedMinistry);
    setMinistryMenuOpen(false);
    setDuplicateNotice(null);
    setDescription(team.description);
    setCoordinatorName(team.coordinator_name);
    setCoordinatorPhone(team.coordinator_phone ?? "");
    setCoordinatorImageId(team.coordinator_image_id);
    setCoordinatorImageUrl(team.coordinator_image_url);
    setTintClass(team.tint_class || null);
    setIsActive(team.is_active);
    setTouched({});
    setFeedback(null);
    setShowForm(true);
    scrollToForm();
  };

  const handleSelectOfficialMinistry = (key: OfficialMinistryKey) => {
    const nextDef = getOfficialMinistryByKey(key);
    if (!nextDef) return;

    if (takenMinistryKeys.has(key)) {
      setDuplicateNotice(`Already ${nextDef.label} ministry exists.`);
      setMinistryMenuOpen(false);
      return;
    }

    const prevDef = getOfficialMinistryByKey(officialMinistry);
    setDuplicateNotice(null);
    setOfficialMinistry(key);
    setTouched((prev) => ({ ...prev, officialMinistry: true }));
    if (!editingId || !name.trim() || name === prevDef?.teamName) {
      setName(nextDef.teamName);
    }
    setMinistryMenuOpen(false);
  };

  const submitTeamPayload = async (origin?: ParticleOriginSnapshot | null) => {
    setSaving(true);
    setFeedback(null);
    setRetryAction(null);
    const wasEditing = Boolean(editingId);

    const resolvedMinistry =
      teamType === "ministry" ? officialMinistry || null : null;
    const officialDef = getOfficialMinistryByKey(resolvedMinistry);

    let committedAssetId = coordinatorImageId;
    let committedAssetUrl = coordinatorImageUrl;
    let uploadedJustNowId: string | null = null;

    if (uploaderRef.current?.hasStagedFile()) {
      const uploaded = await uploaderRef.current.commitUpload(
        coordinatorName.trim() || name.trim()
      );
      if (!uploaded) {
        setSaving(false);
        setFeedback({
          type: "err",
          text: "Photo upload failed before saving. No team or storage record was saved.",
        });
        return;
      }
      committedAssetId = uploaded.id;
      committedAssetUrl = uploaded.public_url;
      uploadedJustNowId = uploaded.id;
    }

    const payload = {
      id: editingId ?? undefined,
      name: name.trim(),
      display_order: displayOrder,
      team_type: teamType,
      official_ministry: resolvedMinistry,
      custom_type_label: null,
      description: description.trim(),
      coordinator_name: coordinatorName.trim(),
      coordinator_phone: coordinatorPhone.trim(),
      coordinator_image_id: committedAssetId,
      tint_class: tintClass,
      is_active: isActive,
    };

    const optimisticRow: TeamRecord = {
      id: editingId ?? `opt-team-${displayOrder}`,
      slug:
        !editingId && officialDef
          ? officialDef.slug
          : name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name: payload.name,
      display_order: displayOrder,
      team_type: teamType,
      official_ministry: resolvedMinistry,
      custom_type_label: null,
      description: payload.description,
      coordinator_name: payload.coordinator_name,
      coordinator_phone: payload.coordinator_phone,
      coordinator_image_id: committedAssetId,
      coordinator_image_url: committedAssetUrl,
      tint_class: tintClass ?? "glass-tint-1",
      is_active: isActive,
    };

    startTransition(async () => {
      applyOptimisticTeam({ type: "upsert", team: optimisticRow });
      const res = await upsertTeamAction(payload);
      setSaving(false);
      if (!res.ok) {
        if (uploadedJustNowId) {
          await cleanupOrphanedMediaAction(uploadedJustNowId);
          setCoordinatorImageId(null);
          setCoordinatorImageUrl(null);
        }
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => submitTeamPayload(origin));
        return;
      }

      setFeedback({
        type: "ok",
        text: wasEditing ? "Team updated." : "Team created.",
        subtitle: `${payload.name} · Order #${String(displayOrder).padStart(2, "0")}`,
        details: [
          officialDef
            ? `Ministry: ${officialDef.label}`
            : `Type: ${teamType === "council" ? "Council" : "Ministry Team"}`,
          `Coordinator: ${payload.coordinator_name}`,
          `Phone: ${payload.coordinator_phone}`,
          `Public Website: ${isActive ? "Visible" : "Hidden"}`,
          `Photo: ${committedAssetId ? "Attached" : "None"}`,
        ],
      });
      emitCrudParticles(wasEditing ? "update" : "create", origin);
      resetForm(true);
      router.refresh();
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched({
      name: true,
      displayOrder: true,
      officialMinistry: true,
      coordinatorName: true,
      coordinatorPhone: true,
      description: true,
    });
    if (Object.keys(validationErrors).length > 0) {
      setFeedback({
        type: "err",
        text:
          Object.values(validationErrors)[0] ??
          "Please fix the highlighted fields.",
      });
      return;
    }

    const submitBtn = e.currentTarget.querySelector<HTMLElement>(
      'button[type="submit"]'
    );
    await submitTeamPayload(snapshotElementCenter(submitBtn));
  };

  const runDeleteTeam = async (
    team: TeamRecord,
    origin?: ParticleOriginSnapshot | null
  ) => {
    setDeletingId(team.id);
    setFeedback(null);
    setRetryAction(null);
    startTransition(async () => {
      applyOptimisticTeam({ type: "delete", id: team.id });
      const res = await deleteTeamAction(team.id);
      setDeletingId((current) => (current === team.id ? null : current));
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => runDeleteTeam(team, origin));
        return;
      }
      if (editingId === team.id) resetForm(true);
      setFeedback({ type: "ok", text: `Removed "${team.name}".` });
      emitCrudParticles("delete", origin);
      router.refresh();
    });
  };

  const isFormOpen = showForm || Boolean(editingId);
  const selectedMinistryDef = getOfficialMinistryByKey(officialMinistry);

  const inputClass = (field: TouchedField) => {
    const showError = touched[field] && Boolean(validationErrors[field]);
    const showValid = touched[field] && !validationErrors[field];
    return `w-full h-11 rounded-xl border bg-soft-white px-3.5 text-sm transition-colors focus:outline-none ${
      showError
        ? "border-red-700 bg-red-50/40 focus:border-red-800"
        : showValid
          ? "border-emerald-700/50 focus:border-primary"
          : "border-primary/25 focus:border-primary"
    }`;
  };

  return (
    <div className="space-y-8">
      <CmsFeedbackBanner
        feedback={feedback}
        onRetry={retryAction}
        onDismiss={() => setFeedback(null)}
      />

      {/* Top Large Box: Current Teams Card Grid + Top-Right Create */}
      <div className="rounded-deck border border-primary/20 bg-soft-white/85 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-primary/15 pb-4">
          <div>
            <span className="font-label text-label-xs uppercase text-on-surface-muted">
              MODULE 01 · COUNCIL ONLY
            </span>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h1 className="font-display text-2xl sm:text-3xl text-on-surface">
                Current Teams
              </h1>
              <span className="rounded-full border border-primary/20 bg-warm-sand/60 px-3 py-0.5 font-label text-[11px] uppercase text-on-surface-muted tabular-nums">
                {optimisticTeams.length}{" "}
                {optimisticTeams.length === 1 ? "team" : "teams"}
              </span>
              {optimisticTeams.length > 1 && (
                <span className="inline-flex items-center gap-1.5 text-xs text-on-surface-muted">
                  <svg
                    className="h-3.5 w-3.5 opacity-70"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <circle cx="5.5" cy="3.5" r="1.25" />
                    <circle cx="10.5" cy="3.5" r="1.25" />
                    <circle cx="5.5" cy="8" r="1.25" />
                    <circle cx="10.5" cy="8" r="1.25" />
                    <circle cx="5.5" cy="12.5" r="1.25" />
                    <circle cx="10.5" cy="12.5" r="1.25" />
                  </svg>
                  Hold &amp; drag cards to reorder
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="cms-btn-press inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-label text-label-xs uppercase tracking-wider text-soft-white shadow-sm hover:bg-primary/90 cursor-pointer"
          >
            <span className="text-base leading-none" aria-hidden="true">
              +
            </span>
            <span>Create</span>
          </button>
        </div>

        {optimisticTeams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-primary/25 bg-warm-sand/25 px-6 py-10 text-center space-y-3">
            <p className="font-display text-lg text-on-surface">
              No teams added yet
            </p>
            <p className="text-sm text-on-surface-muted">
              Create your first official ministry team to display it here.
            </p>
            <div>
              <button
                type="button"
                onClick={openCreateForm}
                className="cms-btn-press inline-flex items-center gap-2 rounded-full border border-primary/30 bg-soft-white px-4 py-2 font-label text-label-xs uppercase text-primary hover:bg-warm-sand/50 cursor-pointer"
              >
                + Create First Team
              </button>
            </div>
          </div>
        ) : (
          <SilkReorderGrid
            items={optimisticTeams}
            disabled={reorderingId !== null || deletingId !== null}
            onReorder={runReorderTeam}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
            renderItem={(team, index, dragMeta) => {
              const isBeingEdited = editingId === team.id;
              const officialLabel = getOfficialMinistryLabel(
                team.official_ministry ??
                  inferOfficialMinistry(team.slug, team.name)
              );
              const typeLabel =
                team.team_type === "ministry" && officialLabel
                  ? officialLabel
                  : team.team_type;
              const isMoving = reorderingId === team.id;

              return (
                <div
                  className={`flex h-full flex-col justify-between gap-4 rounded-2xl border p-5 transition-all duration-200 ${
                    isBeingEdited
                      ? "border-primary bg-warm-sand/55 shadow-sm"
                      : dragMeta.isHolding
                        ? "border-primary/45 bg-soft-white shadow-md"
                        : "border-primary/18 bg-warm-sand/25 hover:border-primary/35 hover:bg-warm-sand/45"
                  } ${isMoving ? "opacity-75" : ""}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {team.coordinator_image_url && (
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-primary/20 bg-soft-white">
                            <Image
                              src={team.coordinator_image_url}
                              alt={team.coordinator_name}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-soft-white border border-primary/15 px-2 py-0.5 font-label text-[10px] uppercase text-on-surface-muted tabular-nums">
                              #{String(index + 1).padStart(2, "0")}
                            </span>
                            <span className="rounded-full bg-warm-sand px-2 py-0.5 font-label text-[10px] uppercase text-on-surface-muted">
                              {typeLabel}
                            </span>
                            {!team.is_active && (
                              <span className="rounded-full bg-red-100 px-2 py-0.5 font-label text-[10px] uppercase text-red-900">
                                Hidden
                              </span>
                            )}
                          </div>
                          <h2 className="mt-1.5 font-display text-lg text-on-surface leading-snug truncate">
                            {team.name}
                          </h2>
                        </div>
                      </div>

                      {/* Subtle grip handle + accessible move buttons */}
                      {optimisticTeams.length > 1 && (
                        <div className="flex items-center gap-1 shrink-0" data-no-drag="true">
                          <button
                            type="button"
                            onClick={dragMeta.moveUp}
                            disabled={dragMeta.isFirst || reorderingId !== null}
                            aria-label={`Move ${team.name} up`}
                            className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-primary/15 bg-soft-white/80 text-on-surface-muted hover:text-on-surface hover:bg-warm-sand disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                          >
                            <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M4 10l4-4 4 4" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={dragMeta.moveDown}
                            disabled={dragMeta.isLast || reorderingId !== null}
                            aria-label={`Move ${team.name} down`}
                            className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-primary/15 bg-soft-white/80 text-on-surface-muted hover:text-on-surface hover:bg-warm-sand disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                          >
                            <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M4 6l4 4 4-4" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            {...dragMeta.dragHandleProps}
                            aria-label={`Hold and drag to reorder ${team.name}`}
                            className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-on-surface-muted/75 hover:text-on-surface hover:bg-warm-sand/80 cursor-grab active:cursor-grabbing touch-none"
                          >
                            <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                              <circle cx="5.5" cy="3.5" r="1.25" />
                              <circle cx="10.5" cy="3.5" r="1.25" />
                              <circle cx="5.5" cy="8" r="1.25" />
                              <circle cx="10.5" cy="8" r="1.25" />
                              <circle cx="5.5" cy="12.5" r="1.25" />
                              <circle cx="10.5" cy="12.5" r="1.25" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-on-surface-muted leading-relaxed line-clamp-2">
                      {team.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-primary/12">
                    <div className="text-xs text-on-surface space-y-0.5">
                      <p className="truncate">
                        <span className="text-on-surface-muted">
                          Coordinator:{" "}
                        </span>
                        <span className="font-medium">
                          {team.coordinator_name}
                        </span>
                      </p>
                      {team.coordinator_phone && (
                        <p className="truncate text-on-surface-muted tabular-nums">
                          Phone: {team.coordinator_phone}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(team)}
                        className="cms-btn-press rounded-lg border border-primary/25 bg-soft-white px-3.5 py-1.5 font-label text-label-xs uppercase hover:bg-warm-sand cursor-pointer"
                      >
                        Edit
                      </button>
                      <HoldConfirmButton
                        label="Delete"
                        holdingLabel="Deleting"
                        pendingLabel="Removing…"
                        ariaLabel={`Hold to delete ${team.name}`}
                        pending={deletingId === team.id}
                        onConfirm={(origin) => runDeleteTeam(team, origin)}
                      />
                    </div>
                  </div>
                </div>
              );
            }}
          />
        )}
      </div>

      {/* Expandable Create / Edit Form Panel */}
      <AnimatePresence initial={false}>
        {isFormOpen && (
          <motion.div
            ref={formRef}
            key={editingId ?? "create-team-form"}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-deck border border-primary/20 bg-soft-white/90 p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 pb-4">
              <div>
                <span className="font-label text-label-xs uppercase text-on-surface-muted">
                  {editingId ? "Update Team Details" : "New Ministry Team"}
                </span>
                <h2 className="mt-1 font-display text-2xl text-on-surface">
                  {editingId ? "Edit Team" : "Create New Team"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => resetForm(true)}
                className="cms-btn-press rounded-full border border-primary/25 px-3.5 py-1.5 font-label text-label-xs uppercase hover:bg-warm-sand cursor-pointer"
              >
                {editingId ? "Cancel Edit" : "Close"}
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
              {/* Row 1: Team Type + Official Ministry Picker */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <span className="block font-label text-label-xs uppercase text-on-surface-muted mb-1.5">
                    Type
                  </span>
                  <div className="h-11 rounded-xl border border-primary/20 bg-warm-sand/35 px-3.5 text-sm flex items-center text-on-surface font-medium">
                    {teamType === "council" ? "Council" : "Ministry Team"}
                  </div>
                  <p className="mt-1 text-[11px] text-on-surface-muted">
                    {teamType === "council"
                      ? "Primary governance record."
                      : "Default & only type for official ministries."}
                  </p>
                </div>

                {teamType === "ministry" && (
                  <div ref={ministryMenuRef} className="sm:col-span-2 relative">
                    <label className="block font-label text-label-xs uppercase text-on-surface-muted mb-1.5">
                      Official Ministry ({OFFICIAL_MINISTRIES.length})
                    </label>
                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={ministryMenuOpen}
                      onClick={() => setMinistryMenuOpen((prev) => !prev)}
                      className={`w-full h-11 rounded-xl border bg-soft-white px-3.5 text-sm flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                        touched.officialMinistry &&
                        validationErrors.officialMinistry
                          ? "border-red-700 bg-red-50/40"
                          : "border-primary/25 hover:border-primary/45"
                      }`}
                    >
                      <span
                        className={
                          selectedMinistryDef
                            ? "text-on-surface truncate"
                            : "text-on-surface-muted truncate"
                        }
                      >
                        {selectedMinistryDef
                          ? `${String(
                              OFFICIAL_MINISTRIES.findIndex(
                                (m) => m.key === selectedMinistryDef.key
                              ) + 1
                            ).padStart(2, "0")}. ${selectedMinistryDef.label}`
                          : "Select official ministry…"}
                      </span>
                      <span
                        className="text-on-surface-muted text-xs shrink-0"
                        aria-hidden="true"
                      >
                        ▾
                      </span>
                    </button>

                    {ministryMenuOpen && (
                      <div
                        role="listbox"
                        aria-label="Official Ministries"
                        className="absolute z-30 mt-1.5 w-full max-h-64 overflow-y-auto rounded-2xl border border-primary/25 bg-soft-white shadow-lg p-1.5 space-y-0.5"
                      >
                        {OFFICIAL_MINISTRIES.map((ministry, idx) => {
                          const isTaken = takenMinistryKeys.has(ministry.key);
                          const isSelected = officialMinistry === ministry.key;
                          return (
                            <button
                              key={ministry.key}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              aria-disabled={isTaken}
                              onClick={() =>
                                handleSelectOfficialMinistry(ministry.key)
                              }
                              className={`w-full rounded-xl px-3 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                                isTaken
                                  ? "opacity-55 bg-warm-sand/30 text-on-surface-muted cursor-not-allowed hover:bg-red-50/60"
                                  : isSelected
                                    ? "bg-primary text-on-primary cursor-pointer"
                                    : "text-on-surface hover:bg-warm-sand/60 cursor-pointer"
                              }`}
                            >
                              <span className="truncate">
                                {String(idx + 1).padStart(2, "0")}.{" "}
                                {ministry.label}
                              </span>
                              {isTaken && (
                                <span className="rounded-full border border-red-800/25 bg-red-50 px-2 py-0.5 font-label text-[10px] uppercase text-red-900 shrink-0">
                                  Already Exists
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {duplicateNotice && (
                      <p
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-error-ink"
                      >
                        {duplicateNotice}
                      </p>
                    )}
                    {!duplicateNotice &&
                      touched.officialMinistry &&
                      validationErrors.officialMinistry && (
                        <p role="alert" className="mt-1.5 text-xs text-error-ink">
                          {validationErrors.officialMinistry}
                        </p>
                      )}
                  </div>
                )}
              </div>

              {/* Row 2: Team Name + Team Order */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="font-label text-label-xs uppercase text-on-surface-muted">
                      Team Name
                    </label>
                    <span className="font-meta text-[11px] text-on-surface-muted tabular-nums">
                      {name.trim().length}/{TEAM_FORM_RULES.name.max}
                    </span>
                  </div>
                  <input
                    ref={nameInputRef}
                    type="text"
                    required
                    minLength={TEAM_FORM_RULES.name.min}
                    maxLength={TEAM_FORM_RULES.name.max}
                    value={name}
                    aria-invalid={
                      touched.name && Boolean(validationErrors.name)
                    }
                    onBlur={() =>
                      setTouched((prev) => ({ ...prev, name: true }))
                    }
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!touched.name) {
                        setTouched((prev) => ({ ...prev, name: true }));
                      }
                    }}
                    placeholder="e.g. Kids Team"
                    className={inputClass("name")}
                  />
                  {touched.name && validationErrors.name ? (
                    <p role="alert" className="mt-1 text-xs text-error-ink">
                      {validationErrors.name}
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-on-surface-muted">
                      Display name shown on cards ({TEAM_FORM_RULES.name.min}–
                      {TEAM_FORM_RULES.name.max} chars).
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-label text-label-xs uppercase text-on-surface-muted mb-1.5">
                    Team Order
                  </label>
                  <input
                    type="number"
                    min={TEAM_FORM_RULES.displayOrder.min}
                    max={TEAM_FORM_RULES.displayOrder.max}
                    required
                    value={displayOrder}
                    aria-invalid={
                      touched.displayOrder &&
                      Boolean(validationErrors.displayOrder)
                    }
                    onBlur={() =>
                      setTouched((prev) => ({ ...prev, displayOrder: true }))
                    }
                    onChange={(e) => {
                      setDisplayOrder(Number(e.target.value));
                      setTouched((prev) => ({ ...prev, displayOrder: true }));
                    }}
                    className={inputClass("displayOrder")}
                  />
                  {touched.displayOrder && validationErrors.displayOrder && (
                    <p role="alert" className="mt-1 text-xs text-error-ink">
                      {validationErrors.displayOrder}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 3: Coordinator Name + Coordinator Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="font-label text-label-xs uppercase text-on-surface-muted">
                      Coordinator Name
                    </label>
                    <span className="font-meta text-[11px] text-on-surface-muted tabular-nums">
                      {coordinatorName.trim().length}/
                      {TEAM_FORM_RULES.coordinatorName.max}
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    minLength={TEAM_FORM_RULES.coordinatorName.min}
                    maxLength={TEAM_FORM_RULES.coordinatorName.max}
                    value={coordinatorName}
                    aria-invalid={
                      touched.coordinatorName &&
                      Boolean(validationErrors.coordinatorName)
                    }
                    onBlur={() =>
                      setTouched((prev) => ({ ...prev, coordinatorName: true }))
                    }
                    onChange={(e) => {
                      setCoordinatorName(e.target.value);
                      if (!touched.coordinatorName) {
                        setTouched((prev) => ({
                          ...prev,
                          coordinatorName: true,
                        }));
                      }
                    }}
                    placeholder="e.g. Neha Mathew"
                    className={inputClass("coordinatorName")}
                  />
                  {touched.coordinatorName &&
                    validationErrors.coordinatorName && (
                      <p role="alert" className="mt-1 text-xs text-error-ink">
                        {validationErrors.coordinatorName}
                      </p>
                    )}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="font-label text-label-xs uppercase text-on-surface-muted">
                      Coordinator Phone
                    </label>
                    <span className="font-meta text-[11px] text-on-surface-muted tabular-nums">
                      {coordinatorPhone.trim().length}/
                      {TEAM_FORM_RULES.coordinatorPhone.max}
                    </span>
                  </div>
                  <input
                    type="tel"
                    required
                    minLength={TEAM_FORM_RULES.coordinatorPhone.min}
                    maxLength={TEAM_FORM_RULES.coordinatorPhone.max}
                    value={coordinatorPhone}
                    aria-invalid={
                      touched.coordinatorPhone &&
                      Boolean(validationErrors.coordinatorPhone)
                    }
                    onBlur={() =>
                      setTouched((prev) => ({
                        ...prev,
                        coordinatorPhone: true,
                      }))
                    }
                    onChange={(e) => {
                      setCoordinatorPhone(e.target.value);
                      if (!touched.coordinatorPhone) {
                        setTouched((prev) => ({
                          ...prev,
                          coordinatorPhone: true,
                        }));
                      }
                    }}
                    placeholder="+91 98000 11101"
                    className={inputClass("coordinatorPhone")}
                  />
                  {touched.coordinatorPhone &&
                  validationErrors.coordinatorPhone ? (
                    <p role="alert" className="mt-1 text-xs text-error-ink">
                      {validationErrors.coordinatorPhone}
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-on-surface-muted">
                      Contact number stored for coordinator directory.
                    </p>
                  )}
                </div>
              </div>

              {/* Row 4: Team Description with Character Counter */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="font-label text-label-xs uppercase text-on-surface-muted">
                    Team Description
                  </label>
                  <span className="font-meta text-[11px] text-on-surface-muted tabular-nums">
                    {description.trim().length}/
                    {TEAM_FORM_RULES.description.max}
                  </span>
                </div>
                <textarea
                  rows={3}
                  required
                  minLength={TEAM_FORM_RULES.description.min}
                  maxLength={TEAM_FORM_RULES.description.max}
                  value={description}
                  aria-invalid={
                    touched.description && Boolean(validationErrors.description)
                  }
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, description: true }))
                  }
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (!touched.description) {
                      setTouched((prev) => ({ ...prev, description: true }));
                    }
                  }}
                  placeholder="Describe the ministry focus and purpose..."
                  className={`w-full rounded-xl border bg-soft-white p-3.5 text-sm transition-colors focus:outline-none ${
                    touched.description && validationErrors.description
                      ? "border-red-700 bg-red-50/40 focus:border-red-800"
                      : touched.description && !validationErrors.description
                        ? "border-emerald-700/50 focus:border-primary"
                        : "border-primary/25 focus:border-primary"
                  }`}
                />
                {touched.description && validationErrors.description ? (
                  <p role="alert" className="mt-1 text-xs text-error-ink">
                    {validationErrors.description}
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-on-surface-muted">
                    Min {TEAM_FORM_RULES.description.min} characters, max{" "}
                    {TEAM_FORM_RULES.description.max} characters.
                  </p>
                )}
              </div>

              {/* Row 5: Card Surface Tint with Purpose + Each Swatch Purpose */}
              <div className="space-y-2.5">
                <div>
                  <label className="block font-label text-label-xs uppercase text-on-surface-muted">
                    Card Surface Tint
                  </label>
                  <p className="mt-0.5 text-xs text-on-surface-muted">
                    Sets the background gradient surface behind this team&apos;s
                    card in the public Teams deck so neighbouring cards feel
                    visually distinct.
                  </p>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Card Surface Tint"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  {SURFACE_TINT_OPTIONS.map((option) => {
                    const selected = tintClass === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() =>
                          setTintClass((prev) =>
                            prev === option.value ? null : option.value
                          )
                        }
                        className={`cms-btn-press rounded-2xl border p-3.5 text-left flex items-start gap-3 transition-all cursor-pointer ${
                          selected
                            ? "border-primary bg-warm-sand/55 shadow-sm ring-1 ring-primary/30"
                            : "border-primary/18 bg-soft-white hover:border-primary/40 hover:bg-warm-sand/25"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 h-9 w-9 shrink-0 rounded-xl ${option.value}`}
                        />
                        <span className="min-w-0 space-y-0.5">
                          <span className="flex items-center gap-2">
                            <span className="font-display text-sm text-on-surface">
                              {option.label}
                            </span>
                            {selected && (
                              <span className="rounded-full bg-primary text-on-primary px-2 py-0.5 font-label text-[9px] uppercase">
                                Selected
                              </span>
                            )}
                          </span>
                          <span className="block text-[11px] text-on-surface-muted leading-snug">
                            {option.purpose}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 6: Drag & Drop Photo Uploader (no quota bar) */}
              <div>
                <label className="block font-label text-label-xs uppercase text-on-surface-muted mb-2">
                  Team Coordinator Photo
                </label>
                <R2ImageUploader
                  ref={uploaderRef}
                  deferred
                  module="teams"
                  currentImageUrl={coordinatorImageUrl}
                  altText={coordinatorName || name}
                  label="Select Photo"
                  onUploaded={(asset) => {
                    setCoordinatorImageId(asset.id);
                    setCoordinatorImageUrl(asset.public_url);
                  }}
                  onClear={() => {
                    setCoordinatorImageId(null);
                    setCoordinatorImageUrl(null);
                  }}
                />
              </div>

              {/* Row 7: Particle Toggle Switch -> Show on public website */}
              <div className="rounded-2xl border border-primary/18 bg-warm-sand/25 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-base text-on-surface">
                      Show on public website
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-label text-[10px] uppercase ${
                        isActive
                          ? "bg-success-surface text-success-ink border border-emerald-800/25"
                          : "bg-warm-sand text-on-surface-muted border border-primary/20"
                      }`}
                    >
                      {isActive ? "Visible" : "Hidden"}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-muted">
                    When turned on, visitors see this team on the home page
                    deck and teams directory.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isActive}
                  aria-label="Show on public website"
                  onClick={(e) => {
                    const next = !isActive;
                    setIsActive(next);
                    emitCrudParticles(
                      next ? "create" : "delete",
                      snapshotElementCenter(e.currentTarget)
                    );
                  }}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer ${
                    isActive
                      ? "bg-primary border-primary"
                      : "bg-warm-sand border-primary/30"
                  }`}
                >
                  <motion.span
                    layout={!prefersReducedMotion}
                    transition={{ type: "spring", stiffness: 520, damping: 32 }}
                    className={`inline-block h-6 w-6 rounded-full shadow-sm ${
                      isActive ? "ml-auto bg-soft-white" : "mr-auto bg-primary/70"
                    }`}
                  />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <CmsActionButton
                  type="submit"
                  pending={saving}
                  pendingLabel="Saving…"
                  className="px-6 py-3"
                >
                  {editingId ? "Update Team" : "Create Team"}
                </CmsActionButton>
                <button
                  type="button"
                  onClick={() => resetForm(true)}
                  className="cms-btn-press rounded-full border border-primary/25 px-5 py-2.5 font-label text-label-xs uppercase hover:bg-warm-sand cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
