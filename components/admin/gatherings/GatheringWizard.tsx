"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CmsActionButton } from "@/components/admin/CmsUiPrimitives";
import {
  format12hLabel,
  formatReadableDate,
  TactileCalendarPicker,
  TactileClockPicker,
} from "@/components/admin/gatherings/TactileSchedulePickers";
import {
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import type { GatheringRecord, GatheringType, TeamRecord } from "@/lib/cms/types";

export const GATHERING_WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const GENERAL_TEAM_OPTION = "__general__";

const WIZARD_STEPS = [
  { id: 1, title: "Gathering Details", short: "Details" },
  { id: 2, title: "Schedule", short: "Schedule" },
  { id: 3, title: "Location & Team", short: "Location" },
  { id: 4, title: "Notes & Visibility", short: "Visibility" },
  { id: 5, title: "Review & Submit", short: "Review" },
] as const;

export interface GatheringGroupOption {
  id: string;
  team_id: string;
  name: string;
}

export interface GatheringMemberOption {
  id: string;
  team_id: string;
  group_id: string | null;
  full_name: string;
  role_label: string;
  phone_display: string | null;
}

export interface GatheringSubmitPayload {
  id?: string;
  title: string;
  recurrence_type: GatheringType;
  day_of_week: number | null;
  specific_date: string | null;
  from_time: string;
  to_time: string;
  location_name: string;
  directions_query: null;
  team_id: string | null;
  group_id: string | null;
  conducted_by: string;
  contact_person_name: string;
  contact_phone: string;
  special_note: string | null;
  cancelled_note: string | null;
  is_featured: boolean;
  is_published: boolean;
}

interface FormState {
  title: string;
  recurrenceType: GatheringType | "";
  teamChoice: string; // "" = unselected, "__general__" = council/general, or team UUID
  dayOfWeek: string; // "" = unselected, "0".."6"
  specificDate: string;
  fromTime: string;
  toTime: string;
  locationName: string;
  groupId: string;
  contactMemberId: string;
  contactPersonName: string;
  contactPhone: string;
  conductedBy: string;
  specialNote: string;
  cancelledNote: string;
  isFeatured: boolean;
  isPublished: boolean;
}

function buildInitialState(
  mode: "create" | "edit",
  gathering: GatheringRecord | null,
  members: GatheringMemberOption[]
): FormState {
  if (mode === "edit" && gathering) {
    const resolvedTeamChoice = gathering.team_id
      ? gathering.team_id
      : GENERAL_TEAM_OPTION;
    const matchedMember = members.find(
      (m) =>
        m.team_id === (gathering.team_id ?? "") &&
        m.full_name.toLowerCase() ===
          gathering.contact_person_name.trim().toLowerCase()
    );
    return {
      title: gathering.title,
      recurrenceType: gathering.recurrence_type,
      teamChoice: resolvedTeamChoice,
      dayOfWeek:
        gathering.day_of_week !== null && gathering.day_of_week !== undefined
          ? String(gathering.day_of_week)
          : "",
      specificDate: gathering.specific_date ?? "",
      fromTime: gathering.from_time.slice(0, 5),
      toTime: gathering.to_time.slice(0, 5),
      locationName: gathering.location_name,
      groupId: gathering.group_id ?? "",
      contactMemberId: matchedMember?.id ?? "__custom__",
      contactPersonName: gathering.contact_person_name,
      contactPhone: gathering.contact_phone,
      conductedBy: gathering.conducted_by,
      specialNote: gathering.special_note ?? "",
      cancelledNote: gathering.cancelled_note ?? "",
      isFeatured: gathering.is_featured,
      isPublished: gathering.is_published,
    };
  }

  return {
    title: "",
    recurrenceType: "",
    teamChoice: "",
    dayOfWeek: "",
    specificDate: "",
    fromTime: "",
    toTime: "",
    locationName: "",
    groupId: "",
    contactMemberId: "",
    contactPersonName: "",
    contactPhone: "",
    conductedBy: "",
    specialNote: "",
    cancelledNote: "",
    isFeatured: false,
    isPublished: true,
  };
}

export function GatheringWizard({
  mode,
  initialGathering,
  allowedTeams,
  teamGroups,
  teamMembers,
  isSuperAdmin,
  saving,
  onCancel,
  onSubmit,
  headingRef,
}: {
  mode: "create" | "edit";
  initialGathering: GatheringRecord | null;
  allowedTeams: Pick<TeamRecord, "id" | "name">[];
  teamGroups: GatheringGroupOption[];
  teamMembers: GatheringMemberOption[];
  isSuperAdmin: boolean;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (
    payload: GatheringSubmitPayload,
    origin: ParticleOriginSnapshot | null
  ) => Promise<void>;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const baseline = useMemo(
    () => buildInitialState(mode, initialGathering, teamMembers),
    [mode, initialGathering, teamMembers]
  );

  const [step, setStep] = useState<number>(1);
  const [form, setForm] = useState<FormState>(baseline);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [shimmerKey, setShimmerKey] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const submitWrapRef = useRef<HTMLSpanElement | null>(null);
  const shimmerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (shimmerTimerRef.current) clearTimeout(shimmerTimerRef.current);
    };
  }, []);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(baseline),
    [form, baseline]
  );

  const actualTeamId =
    form.teamChoice && form.teamChoice !== GENERAL_TEAM_OPTION
      ? form.teamChoice
      : "";

  const availableGroups = useMemo(
    () =>
      actualTeamId
        ? teamGroups.filter((g) => g.team_id === actualTeamId)
        : [],
    [actualTeamId, teamGroups]
  );

  const availableMembers = useMemo(() => {
    if (!actualTeamId) return [];
    const byTeam = teamMembers.filter((m) => m.team_id === actualTeamId);
    if (form.groupId) {
      const byGroup = byTeam.filter((m) => m.group_id === form.groupId);
      return byGroup;
    }
    return byTeam;
  }, [actualTeamId, form.groupId, teamMembers]);

  const selectedTeamName = useMemo(() => {
    if (!form.teamChoice) return "";
    if (form.teamChoice === GENERAL_TEAM_OPTION) {
      return "General / All Teams (Council)";
    }
    return allowedTeams.find((t) => t.id === form.teamChoice)?.name ?? "";
  }, [form.teamChoice, allowedTeams]);

  const selectedGroupName = useMemo(() => {
    if (!form.groupId) return "";
    return availableGroups.find((g) => g.id === form.groupId)?.name ?? "";
  }, [form.groupId, availableGroups]);

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleTeamChange = (nextTeamChoice: string) => {
    setForm((prev) => {
      const nextTeamId =
        nextTeamChoice && nextTeamChoice !== GENERAL_TEAM_OPTION
          ? nextTeamChoice
          : "";
      const nextMembers = nextTeamId
        ? teamMembers.filter((m) => m.team_id === nextTeamId)
        : [];
      const currentContactStillValid = nextMembers.some(
        (m) => m.id === prev.contactMemberId
      );
      return {
        ...prev,
        teamChoice: nextTeamChoice,
        groupId: "",
        contactMemberId: currentContactStillValid ? prev.contactMemberId : "",
        contactPersonName: currentContactStillValid
          ? prev.contactPersonName
          : "",
        contactPhone: currentContactStillValid ? prev.contactPhone : "",
      };
    });
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.teamChoice;
      delete copy.groupId;
      delete copy.contactPersonName;
      delete copy.contactPhone;
      return copy;
    });
  };

  const handleSubTeamChange = (nextGroupId: string) => {
    setForm((prev) => {
      const scopedMembers = actualTeamId
        ? teamMembers.filter(
            (m) =>
              m.team_id === actualTeamId &&
              (!nextGroupId || m.group_id === nextGroupId)
          )
        : [];
      const stillValid = scopedMembers.some(
        (m) => m.id === prev.contactMemberId
      );
      return {
        ...prev,
        groupId: nextGroupId,
        contactMemberId: stillValid ? prev.contactMemberId : "",
        contactPersonName: stillValid ? prev.contactPersonName : "",
        contactPhone: stillValid ? prev.contactPhone : "",
      };
    });
  };

  const handleContactMemberSelect = (memberId: string) => {
    if (!memberId) {
      setForm((prev) => ({
        ...prev,
        contactMemberId: "",
        contactPersonName: "",
        contactPhone: "",
      }));
      return;
    }
    if (memberId === "__custom__") {
      setForm((prev) => ({
        ...prev,
        contactMemberId: "__custom__",
      }));
      return;
    }
    const found = availableMembers.find((m) => m.id === memberId);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      contactMemberId: found.id,
      contactPersonName: found.full_name,
      contactPhone: found.phone_display ?? "",
    }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.contactPersonName;
      delete copy.contactPhone;
      return copy;
    });
  };

  const focusAndShimmerInvalidField = (firstKey: string) => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = containerRef.current?.querySelector<HTMLElement>(
      `[data-field-key="${firstKey}"]`
    );
    if (target) {
      target.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "center",
      });
    }
    if (shimmerTimerRef.current) clearTimeout(shimmerTimerRef.current);
    setShimmerKey(firstKey);
    shimmerTimerRef.current = setTimeout(() => {
      setShimmerKey(null);
    }, 1400);
  };

  const validateStep = (targetStep: number): Record<string, string> => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      const trimmedTitle = form.title.trim();
      if (trimmedTitle.length < 2) {
        nextErrors.title = "Enter a gathering title (at least 2 characters).";
      } else if (trimmedTitle.length > 180) {
        nextErrors.title = "Gathering title cannot exceed 180 characters.";
      }
      if (!form.recurrenceType) {
        nextErrors.recurrenceType =
          "Select whether this gathering is recurring or one-time.";
      }
      if (!form.teamChoice) {
        nextErrors.teamChoice = "Select a Ministry / Team for this gathering.";
      }
    }

    if (targetStep === 2) {
      if (form.recurrenceType === "recurring" && form.dayOfWeek === "") {
        nextErrors.dayOfWeek = "Select the recurring day of the week.";
      }
      if (form.recurrenceType === "dedicated") {
        if (!form.specificDate) {
          nextErrors.specificDate = "Pick a date for this one-time gathering.";
        } else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.specificDate)) {
          nextErrors.specificDate = "Enter a valid YYYY-MM-DD date.";
        } else {
          const [y, m, d] = form.specificDate.split("-").map(Number);
          const dt = new Date(Date.UTC(y, m - 1, d));
          if (
            dt.getUTCFullYear() !== y ||
            dt.getUTCMonth() !== m - 1 ||
            dt.getUTCDate() !== d
          ) {
            nextErrors.specificDate = "Enter a valid calendar date.";
          }
        }
      }
      if (!form.fromTime) {
        nextErrors.fromTime = "Select a start time.";
      }
      if (!form.toTime) {
        nextErrors.toTime = "Select an end time.";
      } else if (form.fromTime && form.toTime <= form.fromTime) {
        nextErrors.toTime = "End time must be later than start time.";
      }
    }

    if (targetStep === 3) {
      const trimmedLocation = form.locationName.trim();
      if (trimmedLocation.length < 2) {
        nextErrors.locationName = "Enter the gathering location name.";
      } else if (trimmedLocation.length > 160) {
        nextErrors.locationName = "Location name cannot exceed 160 characters.";
      }

      const trimmedConducted = form.conductedBy.trim();
      if (trimmedConducted.length < 2) {
        nextErrors.conductedBy = "Enter who conducts this gathering.";
      } else if (trimmedConducted.length > 140) {
        nextErrors.conductedBy = "Conducted by cannot exceed 140 characters.";
      }

      const trimmedContact = form.contactPersonName.trim();
      if (trimmedContact.length < 2) {
        nextErrors.contactPersonName = "Select or enter a contact person.";
      } else if (trimmedContact.length > 120) {
        nextErrors.contactPersonName =
          "Contact person name cannot exceed 120 characters.";
      }

      const trimmedPhone = form.contactPhone.trim();
      const digitsCount = trimmedPhone.replace(/\D/g, "").length;
      if (
        !/^[+\d\s\-()]{7,32}$/.test(trimmedPhone) ||
        digitsCount < 7
      ) {
        nextErrors.contactPhone =
          "Enter a valid phone number (at least 7 digits).";
      }
    }

    if (targetStep === 4) {
      if (form.specialNote.trim().length > 300) {
        nextErrors.specialNote = "Special note cannot exceed 300 characters.";
      }
      if (form.cancelledNote.trim().length > 300) {
        nextErrors.cancelledNote =
          "Cancelled note cannot exceed 300 characters.";
      }
    }

    return nextErrors;
  };

  const handleNext = () => {
    const stepErrors = validateStep(step);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      focusAndShimmerInvalidField(Object.keys(stepErrors)[0]);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(5, s + 1));
  };

  const handleFinalSubmit = async () => {
    const origin = snapshotElementCenter(submitWrapRef.current);

    for (const s of [1, 2, 3, 4]) {
      const stepErrors = validateStep(s);
      if (Object.keys(stepErrors).length > 0) {
        setStep(s);
        setErrors(stepErrors);
        setTimeout(() => {
          focusAndShimmerInvalidField(Object.keys(stepErrors)[0]);
        }, 60);
        return;
      }
    }

    const payload: GatheringSubmitPayload = {
      id: mode === "edit" && initialGathering ? initialGathering.id : undefined,
      title: form.title.trim(),
      recurrence_type: (form.recurrenceType || "recurring") as GatheringType,
      day_of_week:
        form.recurrenceType === "recurring" ? Number(form.dayOfWeek) : null,
      specific_date:
        form.recurrenceType === "dedicated" ? form.specificDate : null,
      from_time: form.fromTime,
      to_time: form.toTime,
      location_name: form.locationName.trim(),
      directions_query: null,
      team_id: actualTeamId || null,
      group_id: actualTeamId && form.groupId ? form.groupId : null,
      conducted_by: form.conductedBy.trim(),
      contact_person_name: form.contactPersonName.trim(),
      contact_phone: form.contactPhone.trim(),
      special_note: form.specialNote.trim() || null,
      cancelled_note: form.cancelledNote.trim() || null,
      is_featured: form.isFeatured,
      is_published: form.isPublished,
    };

    await onSubmit(payload, origin);
  };

  const handleRequestCancel = () => {
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onCancel();
  };

  const fieldWrapperClass = (key: string) =>
    `rounded-xl p-1.5 transition-colors ${
      shimmerKey === key ? "cms-invalid-shimmer" : ""
    }`;

  return (
    <section
      ref={containerRef}
      aria-label={mode === "edit" ? "Edit Gathering Wizard" : "Create Gathering Wizard"}
      className="rounded-xl border border-primary/25 bg-white p-6 sm:p-8 shadow-[0_14px_34px_-18px_rgba(111,78,55,0.2)]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-primary/15 pb-5">
        <div>
          <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
            {mode === "edit" ? "Edit Gathering" : "New Gathering"} · Step {step} of 5
          </span>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="mt-1 font-display text-2xl text-on-surface focus:outline-none"
          >
            {mode === "edit"
              ? `Editing: ${initialGathering?.title ?? "Gathering"}`
              : "Create a Gathering"}
          </h2>
        </div>
        <button
          type="button"
          onClick={handleRequestCancel}
          className="cms-btn-press rounded-lg border border-primary/25 px-3.5 py-2 text-xs font-medium text-on-surface-muted hover:bg-warm-sand hover:text-on-surface cursor-pointer"
        >
          Cancel
        </button>
      </div>

      {/* Unsaved Changes Confirmation */}
      {confirmDiscard && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-700/25 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <span>You have unsaved changes. Discard and close this wizard?</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDiscard(false)}
              className="rounded-lg border border-amber-900/20 bg-white px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-warm-sand cursor-pointer"
            >
              Keep Editing
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 cursor-pointer"
            >
              Discard Changes
            </button>
          </div>
        </div>
      )}

      {/* Progress Stepper */}
      <nav aria-label="Wizard progress" className="mt-6">
        <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {WIZARD_STEPS.map((s) => {
            const isCurrent = s.id === step;
            const isDone = s.id < step;
            return (
              <li key={s.id} className="min-w-0">
                <button
                  type="button"
                  disabled={s.id > step}
                  onClick={() => {
                    if (s.id < step) setStep(s.id);
                  }}
                  aria-label={`Step ${s.id}: ${s.title}`}
                  className={`w-full rounded-lg border px-1.5 sm:px-2.5 py-2 text-center sm:text-left transition-all ${
                    isCurrent
                      ? "border-primary bg-primary text-on-primary shadow-sm"
                      : isDone
                      ? "border-primary/30 bg-[#F7F3EE] text-on-surface hover:bg-warm-sand cursor-pointer"
                      : "border-primary/12 bg-soft-white text-on-surface-muted/70 cursor-not-allowed"
                  }`}
                >
                  <div className="flex items-center justify-center sm:justify-between gap-1">
                    <span className="font-label text-[10px] uppercase tracking-wider opacity-80">
                      <span className="hidden sm:inline">Step </span>
                      {s.id}
                    </span>
                    {isDone && (
                      <span className="hidden sm:inline text-[11px] font-semibold text-primary">
                        ✓
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 hidden sm:block truncate text-xs font-medium">
                    {s.short}
                  </p>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Step Content */}
      <div className="mt-7 space-y-6">
        {/* STEP 1: Gathering Details */}
        {step === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
            <div
              data-field-key="title"
              className={`md:col-span-2 ${fieldWrapperClass("title")}`}
            >
              <label
                htmlFor="wiz-title"
                className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
              >
                Gathering Title <span className="text-red-700">*</span>
              </label>
              <input
                id="wiz-title"
                type="text"
                maxLength={180}
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="e.g. Pala Zonal Praise & Worship Night"
                aria-invalid={Boolean(errors.title)}
                className={`w-full h-11 rounded-lg border bg-white px-3.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                  errors.title ? "border-red-700/70" : "border-primary/25"
                }`}
              />
              {errors.title && (
                <p className="mt-1.5 text-xs text-red-700">{errors.title}</p>
              )}
            </div>

              <div
                data-field-key="recurrenceType"
                className={fieldWrapperClass("recurrenceType")}
              >
                <label
                  htmlFor="wiz-type"
                  className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                >
                  Type of Gathering <span className="text-red-700">*</span>
                </label>
                <select
                  id="wiz-type"
                  value={form.recurrenceType}
                  onChange={(e) => {
                    const nextType = e.target.value as GatheringType | "";
                    updateField("recurrenceType", nextType);
                  }}
                  aria-invalid={Boolean(errors.recurrenceType)}
                  className={`w-full h-11 rounded-lg border bg-white px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                    !form.recurrenceType
                      ? "text-on-surface-muted"
                      : "text-on-surface"
                  } ${
                    errors.recurrenceType
                      ? "border-red-700/70"
                      : "border-primary/25"
                  }`}
                >
                  <option value="">Select gathering type…</option>
                  <option value="recurring">Recurring (Weekly)</option>
                  <option value="dedicated">One-Time (Specific Date)</option>
                </select>
                {errors.recurrenceType && (
                  <p className="mt-1.5 text-xs text-red-700">
                    {errors.recurrenceType}
                  </p>
                )}
              </div>

              <div
                data-field-key="teamChoice"
                className={fieldWrapperClass("teamChoice")}
              >
                <label
                  htmlFor="wiz-team"
                  className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                >
                  Ministry / Team <span className="text-red-700">*</span>
                </label>
                <select
                  id="wiz-team"
                  value={form.teamChoice}
                  onChange={(e) => handleTeamChange(e.target.value)}
                  aria-invalid={Boolean(errors.teamChoice)}
                  className={`w-full h-11 rounded-lg border bg-white px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                    !form.teamChoice
                      ? "text-on-surface-muted"
                      : "text-on-surface"
                  } ${
                    errors.teamChoice
                      ? "border-red-700/70"
                      : "border-primary/25"
                  }`}
                >
                  <option value="">Select ministry or team…</option>
                  {isSuperAdmin && (
                    <option value={GENERAL_TEAM_OPTION}>
                      General / All Teams (Council)
                    </option>
                  )}
                  {allowedTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                {errors.teamChoice && (
                  <p className="mt-1.5 text-xs text-red-700">
                    {errors.teamChoice}
                  </p>
                )}
              </div>
          </div>
        )}

        {/* STEP 2: Schedule */}
        {step === 2 && (
          <div className="space-y-6">
            {form.recurrenceType === "recurring" ? (
              <div
                data-field-key="dayOfWeek"
                className={fieldWrapperClass("dayOfWeek")}
              >
                <label
                  htmlFor="wiz-weekday"
                  className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                >
                  Day of the Week <span className="text-red-700">*</span>
                </label>
                <select
                  id="wiz-weekday"
                  value={form.dayOfWeek}
                  onChange={(e) => updateField("dayOfWeek", e.target.value)}
                  aria-invalid={Boolean(errors.dayOfWeek)}
                  className={`w-full sm:max-w-sm h-11 rounded-lg border bg-white px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                    form.dayOfWeek === ""
                      ? "text-on-surface-muted"
                      : "text-on-surface"
                  } ${
                    errors.dayOfWeek
                      ? "border-red-700/70"
                      : "border-primary/25"
                  }`}
                >
                  <option value="">Select day of the week…</option>
                  {GATHERING_WEEKDAYS.map((day, idx) => (
                    <option key={day} value={String(idx)}>
                      Every {day}
                    </option>
                  ))}
                </select>
                {errors.dayOfWeek && (
                  <p className="mt-1.5 text-xs text-red-700">
                    {errors.dayOfWeek}
                  </p>
                )}
              </div>
            ) : (
              <div
                data-field-key="specificDate"
                className={fieldWrapperClass("specificDate")}
              >
                <span className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-2">
                  Gathering Date <span className="text-red-700">*</span>
                </span>
                <TactileCalendarPicker
                  id="wiz-specific-date"
                  value={form.specificDate}
                  onChange={(next) => updateField("specificDate", next)}
                  invalid={Boolean(errors.specificDate)}
                />
                {errors.specificDate && (
                  <p className="mt-1.5 text-xs text-red-700">
                    {errors.specificDate}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div
                data-field-key="fromTime"
                className={fieldWrapperClass("fromTime")}
              >
                <TactileClockPicker
                  id="wiz-from-time"
                  label="Start Time *"
                  value={form.fromTime}
                  onChange={(next) => updateField("fromTime", next)}
                  invalid={Boolean(errors.fromTime)}
                />
                {errors.fromTime && (
                  <p className="mt-1.5 text-xs text-red-700">
                    {errors.fromTime}
                  </p>
                )}
              </div>

              <div
                data-field-key="toTime"
                className={fieldWrapperClass("toTime")}
              >
                <TactileClockPicker
                  id="wiz-to-time"
                  label="End Time *"
                  value={form.toTime}
                  onChange={(next) => updateField("toTime", next)}
                  invalid={Boolean(errors.toTime)}
                />
                {errors.toTime && (
                  <p className="mt-1.5 text-xs text-red-700">{errors.toTime}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Location & Team Information */}
        {step === 3 && (
          <div className="space-y-5">
            <div
              data-field-key="locationName"
              className={fieldWrapperClass("locationName")}
            >
              <label
                htmlFor="wiz-location"
                className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
              >
                Location Name <span className="text-red-700">*</span>
              </label>
              <input
                id="wiz-location"
                type="text"
                maxLength={160}
                value={form.locationName}
                onChange={(e) => updateField("locationName", e.target.value)}
                placeholder="e.g. St. Thomas Cathedral Parish Hall, Pala"
                aria-invalid={Boolean(errors.locationName)}
                className={`w-full h-11 rounded-lg border bg-white px-3.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                  errors.locationName
                    ? "border-red-700/70"
                    : "border-primary/25"
                }`}
              />
              {errors.locationName && (
                <p className="mt-1.5 text-xs text-red-700">
                  {errors.locationName}
                </p>
              )}
            </div>

            {/* Parent Team & Conditional Sub-Team */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="wiz-team-step3"
                  className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                >
                  Ministry / Team
                </label>
                <select
                  id="wiz-team-step3"
                  value={form.teamChoice}
                  onChange={(e) => handleTeamChange(e.target.value)}
                  className="w-full h-11 rounded-lg border border-primary/25 bg-white px-3.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">Select ministry or team…</option>
                  {isSuperAdmin && (
                    <option value={GENERAL_TEAM_OPTION}>
                      General / All Teams (Council)
                    </option>
                  )}
                  {allowedTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              {availableGroups.length > 0 && (
                <div>
                  <label
                    htmlFor="wiz-subteam"
                    className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                  >
                    Sub-Team / Group (Optional)
                  </label>
                  <select
                    id="wiz-subteam"
                    value={form.groupId}
                    onChange={(e) => handleSubTeamChange(e.target.value)}
                    className="w-full h-11 rounded-lg border border-primary/25 bg-white px-3.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="">All {selectedTeamName} members</option>
                    {availableGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Conducted By (empty by default) */}
            <div
              data-field-key="conductedBy"
              className={fieldWrapperClass("conductedBy")}
            >
              <label
                htmlFor="wiz-conducted"
                className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
              >
                Conducted By <span className="text-red-700">*</span>
              </label>
              <input
                id="wiz-conducted"
                type="text"
                maxLength={140}
                value={form.conductedBy}
                onChange={(e) => updateField("conductedBy", e.target.value)}
                placeholder="e.g. Pala Campus Prayer Group / Music Ministry"
                aria-invalid={Boolean(errors.conductedBy)}
                className={`w-full h-11 rounded-lg border bg-white px-3.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                  errors.conductedBy ? "border-red-700/70" : "border-primary/25"
                }`}
              />
              {errors.conductedBy && (
                <p className="mt-1.5 text-xs text-red-700">
                  {errors.conductedBy}
                </p>
              )}
            </div>

            {/* Contact Person & Auto-populated Phone */}
            <div className="rounded-xl border border-primary/15 bg-[#FAF7F2] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-on-surface-muted">
                  Contact Person Details
                </span>
                {availableMembers.length === 0 && actualTeamId && (
                  <span className="text-xs text-amber-800">
                    No active directory members found for this selection — enter
                    contact details manually.
                  </span>
                )}
              </div>

              {availableMembers.length > 0 && (
                <div
                  data-field-key="contactPersonName"
                  className={fieldWrapperClass("contactPersonName")}
                >
                  <label
                    htmlFor="wiz-contact-select"
                    className="block text-xs font-medium text-on-surface mb-1.5"
                  >
                    Select Contact Person <span className="text-red-700">*</span>
                  </label>
                  <select
                    id="wiz-contact-select"
                    value={form.contactMemberId}
                    onChange={(e) => handleContactMemberSelect(e.target.value)}
                    aria-invalid={Boolean(errors.contactPersonName)}
                    className={`w-full h-11 rounded-lg border bg-white px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                      !form.contactMemberId
                        ? "text-on-surface-muted"
                        : "text-on-surface"
                    } ${
                      errors.contactPersonName
                        ? "border-red-700/70"
                        : "border-primary/25"
                    }`}
                  >
                    <option value="">Select a team member…</option>
                    {availableMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.full_name} ({m.role_label})
                        {m.phone_display ? ` · ${m.phone_display}` : ""}
                      </option>
                    ))}
                    <option value="__custom__">
                      Other / Enter contact manually
                    </option>
                  </select>
                  {errors.contactPersonName &&
                    form.contactMemberId !== "__custom__" && (
                      <p className="mt-1.5 text-xs text-red-700">
                        {errors.contactPersonName}
                      </p>
                    )}
                </div>
              )}

              {(availableMembers.length === 0 ||
                form.contactMemberId === "__custom__" ||
                form.contactMemberId !== "") && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(availableMembers.length === 0 ||
                    form.contactMemberId === "__custom__") && (
                    <div
                      data-field-key="contactPersonName"
                      className={fieldWrapperClass("contactPersonName")}
                    >
                      <label
                        htmlFor="wiz-contact-name"
                        className="block text-xs font-medium text-on-surface mb-1.5"
                      >
                        Contact Person Name{" "}
                        <span className="text-red-700">*</span>
                      </label>
                      <input
                        id="wiz-contact-name"
                        type="text"
                        maxLength={120}
                        value={form.contactPersonName}
                        onChange={(e) =>
                          updateField("contactPersonName", e.target.value)
                        }
                        placeholder="e.g. Arun Jose"
                        aria-invalid={Boolean(errors.contactPersonName)}
                        className={`w-full h-11 rounded-lg border bg-white px-3.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                          errors.contactPersonName
                            ? "border-red-700/70"
                            : "border-primary/25"
                        }`}
                      />
                      {errors.contactPersonName && (
                        <p className="mt-1.5 text-xs text-red-700">
                          {errors.contactPersonName}
                        </p>
                      )}
                    </div>
                  )}

                  <div
                    data-field-key="contactPhone"
                    className={fieldWrapperClass("contactPhone")}
                  >
                    <label
                      htmlFor="wiz-contact-phone"
                      className="block text-xs font-medium text-on-surface mb-1.5"
                    >
                      Contact Phone Number{" "}
                      <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="wiz-contact-phone"
                      type="tel"
                      maxLength={32}
                      value={form.contactPhone}
                      onChange={(e) =>
                        updateField("contactPhone", e.target.value)
                      }
                      placeholder="+91 98000 11105"
                      aria-invalid={Boolean(errors.contactPhone)}
                      className={`w-full h-11 rounded-lg border bg-white px-3.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                        errors.contactPhone
                          ? "border-red-700/70"
                          : "border-primary/25"
                      }`}
                    />
                    {errors.contactPhone && (
                      <p className="mt-1.5 text-xs text-red-700">
                        {errors.contactPhone}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: Additional Information & Visibility */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div
                data-field-key="specialNote"
                className={fieldWrapperClass("specialNote")}
              >
                <label
                  htmlFor="wiz-special-note"
                  className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                >
                  Special Note (Optional)
                </label>
                <input
                  id="wiz-special-note"
                  type="text"
                  maxLength={300}
                  value={form.specialNote}
                  onChange={(e) => updateField("specialNote", e.target.value)}
                  placeholder="e.g. Open to all college students…"
                  aria-invalid={Boolean(errors.specialNote)}
                  className={`w-full h-11 rounded-lg border bg-white px-3.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                    errors.specialNote ? "border-red-700/70" : "border-primary/25"
                  }`}
                />
                {errors.specialNote && (
                  <p className="mt-1.5 text-xs text-red-700">
                    {errors.specialNote}
                  </p>
                )}
              </div>
              <div
                data-field-key="cancelledNote"
                className={fieldWrapperClass("cancelledNote")}
              >
                <label
                  htmlFor="wiz-cancelled-note"
                  className="block text-xs font-medium uppercase tracking-wider text-on-surface-muted mb-1.5"
                >
                  Cancelled Note (Optional)
                </label>
                <input
                  id="wiz-cancelled-note"
                  type="text"
                  maxLength={300}
                  value={form.cancelledNote}
                  onChange={(e) => updateField("cancelledNote", e.target.value)}
                  placeholder="e.g. Paused this week due to retreat…"
                  aria-invalid={Boolean(errors.cancelledNote)}
                  className={`w-full h-11 rounded-lg border bg-white px-3.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                    errors.cancelledNote
                      ? "border-red-700/70"
                      : "border-primary/25"
                  }`}
                />
                {errors.cancelledNote && (
                  <p className="mt-1.5 text-xs text-red-700">
                    {errors.cancelledNote}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Featured on Main Page */}
              <button
                type="button"
                role="switch"
                aria-checked={form.isFeatured}
                onClick={() => updateField("isFeatured", !form.isFeatured)}
                className={`flex items-center justify-between gap-4 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  form.isFeatured
                    ? "border-primary/45 bg-[#FAF5EE] shadow-sm"
                    : "border-primary/18 bg-white hover:border-primary/30"
                }`}
              >
                <div>
                  <p className="text-sm font-medium text-on-surface">
                    Featured on Main Page
                  </p>
                  <p className="mt-0.5 text-xs text-on-surface-muted">
                    {form.isFeatured
                      ? "Highlighted in the Main Page gatherings spotlight."
                      : "Shown only in the full Gatherings Calendar."}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                    form.isFeatured
                      ? "border-primary bg-primary"
                      : "border-primary/25 bg-[#E7DED4]"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                      form.isFeatured ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </span>
              </button>

              {/* Published Toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={form.isPublished}
                onClick={() => updateField("isPublished", !form.isPublished)}
                className={`flex items-center justify-between gap-4 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  form.isPublished
                    ? "border-emerald-700/40 bg-emerald-50/75 shadow-sm"
                    : "border-amber-700/35 bg-amber-50/75"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-on-surface">
                      Publishing Status
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 font-label text-[10px] uppercase tracking-wider ${
                        form.isPublished
                          ? "bg-emerald-700 text-white"
                          : "bg-amber-800 text-white"
                      }`}
                    >
                      {form.isPublished ? "Published" : "Unpublished"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-on-surface-muted">
                    {form.isPublished
                      ? "Live and visible to visitors on the public schedule."
                      : "Saved as draft — hidden from public visitors."}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                    form.isPublished
                      ? "border-emerald-700 bg-emerald-700"
                      : "border-amber-800/40 bg-amber-200"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                      form.isPublished ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Review & Submit */}
        {step === 5 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ReviewSection
              title="Gathering Details"
              onEdit={() => setStep(1)}
              rows={[
                { label: "Title", value: form.title },
                {
                  label: "Type",
                  value:
                    form.recurrenceType === "recurring"
                      ? "Recurring (Weekly)"
                      : "One-Time (Specific Date)",
                },
              ]}
            />

            <ReviewSection
              title="Schedule"
              onEdit={() => setStep(2)}
              rows={[
                {
                  label:
                    form.recurrenceType === "recurring" ? "Day" : "Date",
                  value:
                    form.recurrenceType === "recurring"
                      ? `Every ${GATHERING_WEEKDAYS[Number(form.dayOfWeek)]}`
                      : formatReadableDate(form.specificDate),
                },
                {
                  label: "Time",
                  value: `${format12hLabel(form.fromTime)} – ${format12hLabel(
                    form.toTime
                  )}`,
                },
              ]}
            />

            <ReviewSection
              title="Location and Team"
              onEdit={() => setStep(3)}
              rows={[
                { label: "Location", value: form.locationName },
                { label: "Ministry / Team", value: selectedTeamName },
                ...(selectedGroupName
                  ? [{ label: "Sub-Team", value: selectedGroupName }]
                  : []),
                { label: "Conducted By", value: form.conductedBy },
              ]}
            />

            <ReviewSection
              title="Contact Information"
              onEdit={() => setStep(3)}
              rows={[
                { label: "Contact Person", value: form.contactPersonName },
                { label: "Phone Number", value: form.contactPhone },
              ]}
            />

            <ReviewSection
              title="Additional Information"
              onEdit={() => setStep(4)}
              rows={[
                {
                  label: "Special Note",
                  value: form.specialNote.trim() || "None",
                },
                {
                  label: "Cancelled Note",
                  value: form.cancelledNote.trim() || "None",
                },
              ]}
            />

            <ReviewSection
              title="Publishing Status"
              onEdit={() => setStep(4)}
              rows={[
                {
                  label: "Visibility",
                  value: form.isPublished
                    ? "Published (Public)"
                    : "Unpublished (Draft)",
                },
                {
                  label: "Main Page",
                  value: form.isFeatured
                    ? "Featured on Main Page"
                    : "Standard Calendar Listing",
                },
              ]}
            />
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-primary/15 pt-5">
        <div>
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={saving}
              className="cms-btn-press rounded-lg border border-primary/25 bg-white px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-on-surface hover:bg-warm-sand cursor-pointer disabled:opacity-50"
            >
              Back
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="cms-btn-press rounded-lg bg-primary px-5 py-2.5 text-xs font-medium uppercase tracking-wider text-on-primary hover:bg-primary/90 cursor-pointer"
            >
              Continue
            </button>
          ) : (
            <span ref={submitWrapRef} className="inline-flex">
              <CmsActionButton
                type="button"
                pending={saving}
                pendingLabel={
                  mode === "edit" ? "Saving Changes…" : "Creating Gathering…"
                }
                onClick={handleFinalSubmit}
                className="rounded-lg px-6 py-2.5"
              >
                {mode === "edit" ? "Save Changes" : "Create Gathering"}
              </CmsActionButton>
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

function ReviewSection({
  title,
  onEdit,
  rows,
}: {
  title: string;
  onEdit: () => void;
  rows: Array<{ label: string; value: string }>;
}) {
  return (
    <div className="rounded-xl border border-primary/15 bg-[#FAF7F2] p-4">
      <div className="flex items-center justify-between gap-2 border-b border-primary/10 pb-2">
        <h3 className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
          {title}
        </h3>
        <button
          type="button"
          onClick={onEdit}
          className="text-xs font-medium text-primary hover:underline cursor-pointer"
        >
          Edit
        </button>
      </div>
      <dl className="mt-2.5 space-y-1.5 text-xs">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-4">
            <dt className="text-on-surface-muted">{r.label}</dt>
            <dd className="text-right font-medium text-on-surface">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
