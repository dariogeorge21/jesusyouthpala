"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deletePrayerRequestAction,
  prayForPrivateRequestAction,
  togglePrayerRequestApprovalAction,
  updatePrayerCornerSettingsAction,
} from "@/app/(admin)/actions";
import {
  CmsFeedbackBanner,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import { SquashToggleTrack } from "@/components/ui/SquashToggle";
import {
  PrayerRequestItem,
  type PrayerItemPendingState,
} from "@/components/admin/prayer/PrayerRequestItem";
import {
  emitCrudParticles,
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import type {
  PrayerCornerSettingsRecord,
  PrayerRequestRecord,
} from "@/lib/cms/types";

const HOLD_DURATION_MS = 900;
const DIGIT_STACK = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function RollingCounter({ value }: { value: number }) {
  const formatted = Math.max(0, Math.floor(value)).toLocaleString("en-US");
  return (
    <span
      className="inline-flex items-baseline font-display text-3xl text-on-surface tabular-nums leading-none overflow-hidden select-none"
      aria-label={formatted}
    >
      {formatted.split("").map((char, idx) => {
        const isDigit = char >= "0" && char <= "9";
        if (!isDigit) {
          return (
            <span key={`sep-${idx}`} className="leading-none">
              {char}
            </span>
          );
        }
        const digit = Number(char);
        return (
          <span
            key={`digit-${formatted.length - idx}`}
            className="relative inline-block h-[1em] w-[0.6em] overflow-hidden align-baseline"
          >
            <span
              className="flex flex-col items-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
              style={{ transform: `translateY(-${digit * 10}%)` }}
            >
              {DIGIT_STACK.map((n) => (
                <span key={n} className="h-[1em] leading-[1em]">
                  {n}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function PrayerCornerManager({
  initialSettings,
  initialRequests,
  canManageSettings = true,
}: {
  initialSettings: PrayerCornerSettingsRecord;
  initialRequests: PrayerRequestRecord[];
  canManageSettings?: boolean;
}) {
  const router = useRouter();
  const [rosaryEnabled, setRosaryEnabled] = useState(
    initialSettings.rosary_counter_enabled
  );
  const [savedGlobalCount, setSavedGlobalCount] = useState(
    initialSettings.rosary_global_count
  );
  const [draftGlobalCount, setDraftGlobalCount] = useState(
    initialSettings.rosary_global_count
  );
  const [editingCount, setEditingCount] = useState(false);
  const [savingCount, setSavingCount] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);
  const holdOriginRef = useRef<ParticleOriginSnapshot | null>(null);
  const holdTriggeredRef = useRef(false);

  const [filter, setFilter] = useState<"all" | "public" | "private">("all");
  const [prayedIds, setPrayedIds] = useState<Record<string, number>>({});
  const [justPrayedIds, setJustPrayedIds] = useState<Record<string, boolean>>(
    {}
  );
  const [pendingById, setPendingById] = useState<
    Record<string, PrayerItemPendingState>
  >({});
  const [savingSettings, setSavingSettings] = useState(false);
  const [, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [retryAction, setRetryAction] = useState<(() => Promise<void>) | null>(
    null
  );

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
      }
    };
  }, []);

  const isGlobalCountDirty = draftGlobalCount !== savedGlobalCount;

  const cancelHold = () => {
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    holdTriggeredRef.current = false;
    setHoldProgress(0);
  };

  const handleSaveGlobalCount = async (
    targetValue: number,
    origin?: ParticleOriginSnapshot | null
  ) => {
    const safeValue = Math.max(0, Math.floor(targetValue));
    setSavingCount(true);
    setFeedback(null);
    setRetryAction(null);
    try {
      const res = await updatePrayerCornerSettingsAction({
        rosary_counter_enabled: rosaryEnabled,
        rosary_global_count: safeValue,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => handleSaveGlobalCount(safeValue, origin));
      } else {
        setSavedGlobalCount(safeValue);
        setDraftGlobalCount(safeValue);
        setEditingCount(false);
        setFeedback({
          type: "ok",
          text: `Global Rosary counter updated to ${safeValue.toLocaleString("en-US")}.`,
        });
        emitCrudParticles("update", origin);
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Unable to update global counter." });
      setRetryAction(() => () => handleSaveGlobalCount(safeValue, origin));
    } finally {
      setSavingCount(false);
      setHoldProgress(0);
    }
  };

  const startHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isGlobalCountDirty || savingCount) return;
    holdOriginRef.current = snapshotElementCenter(e.currentTarget);
    holdStartRef.current = performance.now();
    holdTriggeredRef.current = false;

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - holdStartRef.current) / HOLD_DURATION_MS) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        if (!holdTriggeredRef.current) {
          holdTriggeredRef.current = true;
          holdRafRef.current = null;
          void handleSaveGlobalCount(draftGlobalCount, holdOriginRef.current);
        }
        return;
      }
      holdRafRef.current = window.requestAnimationFrame(tick);
    };

    holdRafRef.current = window.requestAnimationFrame(tick);
  };

  const [optimisticRequests, applyOptimisticRequest] = useOptimistic(
    initialRequests,
    (
      state: PrayerRequestRecord[],
      action:
        | { type: "pray"; id: string }
        | { type: "approval"; id: string; isApproved: boolean }
        | { type: "delete"; id: string }
    ) => {
      switch (action.type) {
        case "pray":
          return state.map((item) =>
            item.id === action.id
              ? { ...item, prayed_count: item.prayed_count + 1 }
              : item
          );
        case "approval":
          return state.map((item) =>
            item.id === action.id
              ? { ...item, is_approved: action.isApproved }
              : item
          );
        case "delete":
          return state.filter((item) => item.id !== action.id);
      }
    }
  );

  const handleSaveSettings = async (
    nextValue: boolean,
    origin?: ParticleOriginSnapshot | null
  ) => {
    const previousValue = rosaryEnabled;
    setRosaryEnabled(nextValue);
    setSavingSettings(true);
    setFeedback(null);
    setRetryAction(null);
    try {
      const res = await updatePrayerCornerSettingsAction({
        rosary_counter_enabled: nextValue,
      });
      if (!res.ok) {
        setRosaryEnabled(previousValue);
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => handleSaveSettings(nextValue, origin));
      } else {
        setFeedback({
          type: "ok",
          text: nextValue
            ? "Rosary counter is now live on the site."
            : "Rosary counter is now paused.",
        });
        emitCrudParticles("update", origin);
        router.refresh();
      }
    } catch {
      setRosaryEnabled(previousValue);
      setFeedback({ type: "err", text: "Unable to save settings." });
      setRetryAction(() => () => handleSaveSettings(nextValue, origin));
    } finally {
      setSavingSettings(false);
    }
  };

  const setItemPending = (
    id: string,
    patch: Partial<PrayerItemPendingState>
  ) => {
    setPendingById((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? {}), ...patch },
    }));
  };

  const handlePrayForRequest = (
    req: PrayerRequestRecord,
    origin?: ParticleOriginSnapshot | null
  ) => {
    if (prayedIds[req.id] !== undefined || pendingById[req.id]?.praying) return;
    setFeedback(null);
    setRetryAction(null);
    const optimisticNext = req.prayed_count + 1;
    setPrayedIds((prev) => ({ ...prev, [req.id]: optimisticNext }));
    setJustPrayedIds((prev) => ({ ...prev, [req.id]: true }));
    setItemPending(req.id, { praying: true });
    setTimeout(() => {
      setJustPrayedIds((prev) => {
        const copy = { ...prev };
        delete copy[req.id];
        return copy;
      });
    }, 1700);

    startTransition(async () => {
      applyOptimisticRequest({ type: "pray", id: req.id });
      const res = await prayForPrivateRequestAction(req.id);
      setItemPending(req.id, { praying: false });
      if (res.ok && res.data) {
        setPrayedIds((prev) => ({
          ...prev,
          [req.id]: res.data?.prayed_count ?? optimisticNext,
        }));
        setFeedback({
          type: "ok",
          text: `Prayer recorded for ${req.author_name}.`,
        });
        emitCrudParticles("update", origin);
        router.refresh();
      } else if (!res.ok) {
        setPrayedIds((prev) => {
          const copy = { ...prev };
          delete copy[req.id];
          return copy;
        });
        setJustPrayedIds((prev) => {
          const copy = { ...prev };
          delete copy[req.id];
          return copy;
        });
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => async () => handlePrayForRequest(req, origin));
      }
    });
  };

  const handleToggleApproval = (
    req: PrayerRequestRecord,
    origin?: ParticleOriginSnapshot | null
  ) => {
    if (pendingById[req.id]?.togglingApproval) return;
    const nextApproved = !req.is_approved;
    setFeedback(null);
    setRetryAction(null);
    setItemPending(req.id, { togglingApproval: true });
    startTransition(async () => {
      applyOptimisticRequest({
        type: "approval",
        id: req.id,
        isApproved: nextApproved,
      });
      const res = await togglePrayerRequestApprovalAction(req.id, nextApproved);
      setItemPending(req.id, { togglingApproval: false });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => async () => handleToggleApproval(req, origin));
        return;
      }
      setFeedback({
        type: "ok",
        text: nextApproved
          ? "Prayer request approved for public view."
          : "Prayer request hidden from public view.",
      });
      emitCrudParticles("update", origin);
      router.refresh();
    });
  };

  const handleDeleteRequest = (
    req: PrayerRequestRecord,
    origin?: ParticleOriginSnapshot | null
  ) => {
    if (pendingById[req.id]?.deleting) return;
    setFeedback(null);
    setRetryAction(null);
    setItemPending(req.id, { deleting: true });
    startTransition(async () => {
      applyOptimisticRequest({ type: "delete", id: req.id });
      const res = await deletePrayerRequestAction(req.id);
      setItemPending(req.id, { deleting: false });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => async () => handleDeleteRequest(req, origin));
        return;
      }
      setFeedback({ type: "ok", text: "Prayer request deleted." });
      emitCrudParticles("delete", origin);
      router.refresh();
    });
  };

  const publicCount = optimisticRequests.filter(
    (r) => r.visibility === "public"
  ).length;
  const privateCount = optimisticRequests.filter(
    (r) => r.visibility === "private"
  ).length;

  const filteredRequests = optimisticRequests.filter((r) =>
    filter === "all" ? true : r.visibility === filter
  );

  return (
    <div className="space-y-8">
      {/* Settings Card (Council + Intercession Team only) */}
      {canManageSettings && (
        <div className="rounded-deck border border-primary/20 bg-soft-white/85 p-6 sm:p-8">
          <span className="font-label text-label-xs uppercase text-on-surface-muted">
            MODULE 03 · COUNCIL &amp; INTERCESSION TEAM ONLY
          </span>
          <h1 className="mt-1 font-display text-2xl text-on-surface">
            Prayer Corner Controls
          </h1>

          <div className="mt-4">
            <CmsFeedbackBanner
              feedback={feedback}
              onRetry={retryAction}
              onDismiss={() => setFeedback(null)}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-stretch">
            {/* Interactive Toggle Card */}
            <div
              className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                rosaryEnabled
                  ? "border-primary/35 bg-soft-white"
                  : "border-primary/15 bg-warm-off-white/70"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-title text-base text-on-surface">
                    Rosary / Hail Mary Counter
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label text-[10px] uppercase tracking-wider ${
                      rosaryEnabled
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-warm-sand/70 text-on-surface-muted border border-primary/15"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        rosaryEnabled ? "bg-emerald-600" : "bg-on-surface-muted/60"
                      }`}
                    />
                    {savingSettings
                      ? "Saving…"
                      : rosaryEnabled
                        ? "Live on site"
                        : "Paused"}
                  </span>
                </div>
                <p className="text-xs text-on-surface-muted leading-relaxed max-w-md">
                  {rosaryEnabled
                    ? "Visitors can see and tap the live interactive Rosary bead counter on the main public page."
                    : "The interactive Rosary bead counter is currently hidden from the main public page."}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={rosaryEnabled}
                aria-busy={savingSettings}
                aria-label="Toggle Rosary / Hail Mary Counter"
                disabled={savingSettings}
                onClick={(e) => {
                  const origin = snapshotElementCenter(e.currentTarget);
                  void handleSaveSettings(!rosaryEnabled, origin);
                }}
                className="shrink-0 rounded-full cursor-pointer disabled:opacity-60 disabled:cursor-wait focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <SquashToggleTrack
                  checked={rosaryEnabled}
                  size="lg"
                  tone="primary"
                  offClassName="border-primary/25 bg-primary/15"
                />
              </button>
            </div>

            {/* Global Total Roller & Hold-to-Update Tile */}
            <div className="rounded-2xl border border-primary/20 bg-warm-sand/35 px-4 sm:px-5 py-4 flex flex-col justify-between gap-3 w-full sm:w-auto sm:min-w-[230px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                  Global Total
                </span>
                {isGlobalCountDirty && !savingCount && (
                  <button
                    type="button"
                    onClick={() => {
                      cancelHold();
                      setDraftGlobalCount(savedGlobalCount);
                      setEditingCount(false);
                    }}
                    className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted hover:text-on-surface underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label="Decrease global counter"
                  disabled={savingCount || draftGlobalCount <= 0}
                  onClick={() => {
                    setEditingCount(false);
                    setDraftGlobalCount((prev) => Math.max(0, prev - 1));
                  }}
                  className="h-7 w-7 rounded-full border border-primary/25 bg-soft-white text-on-surface flex items-center justify-center text-sm leading-none hover:border-primary hover:bg-primary/5 disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
                >
                  −
                </button>

                {editingCount ? (
                  <input
                    type="number"
                    min={0}
                    max={999999999}
                    autoFocus
                    value={draftGlobalCount}
                    onChange={(e) => {
                      const next = Number.parseInt(e.target.value, 10);
                      setDraftGlobalCount(Number.isNaN(next) ? 0 : Math.max(0, next));
                    }}
                    onBlur={() => setEditingCount(false)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "Escape") {
                        setEditingCount(false);
                      }
                    }}
                    className="w-28 rounded-md border border-primary/40 bg-white px-2 py-0.5 text-center font-display text-2xl text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                ) : (
                  <button
                    type="button"
                    title="Click to edit exact value"
                    onClick={() => setEditingCount(true)}
                    className="cursor-text hover:opacity-80 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded"
                  >
                    <RollingCounter value={draftGlobalCount} />
                  </button>
                )}

                <button
                  type="button"
                  aria-label="Increase global counter"
                  disabled={savingCount}
                  onClick={() => {
                    setEditingCount(false);
                    setDraftGlobalCount((prev) => prev + 1);
                  }}
                  className="h-7 w-7 rounded-full border border-primary/25 bg-soft-white text-on-surface flex items-center justify-center text-sm leading-none hover:border-primary hover:bg-primary/5 disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
                >
                  +
                </button>
              </div>

              {isGlobalCountDirty ? (
                <button
                  type="button"
                  disabled={savingCount}
                  onPointerDown={startHold}
                  onPointerUp={cancelHold}
                  onPointerLeave={cancelHold}
                  onPointerCancel={cancelHold}
                  onContextMenu={(e) => e.preventDefault()}
                  className="relative overflow-hidden h-8 rounded-full border border-primary/40 bg-soft-white px-3 font-label text-[10px] uppercase tracking-wider text-on-surface select-none touch-none cursor-pointer disabled:opacity-70 disabled:cursor-wait"
                >
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 bg-primary/25 transition-none"
                    style={{ width: `${holdProgress}%` }}
                  />
                  <span className="relative z-10">
                    {savingCount
                      ? "Updating…"
                      : holdProgress > 0
                        ? "Keep holding…"
                        : "Hold to update"}
                  </span>
                </button>
              ) : (
                <span className="text-[11px] text-on-surface-muted text-center">
                  Hail Marys prayed
                </span>
              )}
            </div>
          </div>

          {/* DB-backed Daily / Monthly / Total Rosary Stats */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-primary/15 bg-warm-off-white/75 px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <span className="block font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                  Prayed Today (IST)
                </span>
                <span className="mt-1 block font-display text-2xl text-on-surface tabular-nums leading-none">
                  {(initialSettings.rosary_daily_count ?? 0).toLocaleString("en-US")}
                </span>
              </div>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-medium shrink-0">
                1D
              </span>
            </div>

            <div className="rounded-2xl border border-primary/15 bg-warm-off-white/75 px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <span className="block font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                  This Month
                </span>
                <span className="mt-1 block font-display text-2xl text-on-surface tabular-nums leading-none">
                  {(initialSettings.rosary_monthly_count ?? 0).toLocaleString("en-US")}
                </span>
              </div>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-warm-sand/80 text-on-surface border border-primary/20 text-xs font-medium shrink-0">
                1M
              </span>
            </div>

            <div className="rounded-2xl border border-primary/15 bg-warm-off-white/75 px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <span className="block font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                  Lifetime Total
                </span>
                <span className="mt-1 block font-display text-2xl text-on-surface tabular-nums leading-none">
                  {savedGlobalCount.toLocaleString("en-US")}
                </span>
              </div>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-pale-lavender/70 text-on-secondary border border-primary/15 text-xs font-medium shrink-0">
                ALL
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Prayer Requests Section (Editorial Header + Structured List) */}
      <section
        aria-label="Prayer Requests"
        className="rounded-2xl border border-primary/15 bg-white/95 p-6 sm:p-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-primary/12">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-display text-2xl text-on-surface">
                Prayer Requests
              </h2>
              <span className="inline-flex items-center rounded-full bg-[#EFE7DD] px-2.5 py-0.5 font-label text-xs font-medium text-on-surface tabular-nums">
                {optimisticRequests.length}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-on-surface-muted">
              Manage community prayer intentions and keep track of your
              intercessions.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter prayer requests"
            className="inline-flex self-start md:self-auto rounded-xl border border-primary/18 bg-[#FAF7F2] p-1"
          >
            {(
              [
                { key: "all", label: "All", count: optimisticRequests.length },
                { key: "public", label: "Public", count: publicCount },
                { key: "private", label: "Private", count: privateCount },
              ] as const
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.key)}
                  className={`relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? "text-on-primary"
                      : "text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="prayer-filter-tab-pill"
                      transition={{ type: "spring", stiffness: 520, damping: 36 }}
                      className="absolute inset-0 rounded-lg bg-primary shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                  <span
                    className={`relative z-10 tabular-nums text-[11px] ${
                      active ? "opacity-85" : "opacity-65"
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {!canManageSettings && feedback && (
          <div className="mt-5">
            <CmsFeedbackBanner
              feedback={feedback}
              onRetry={retryAction}
              onDismiss={() => setFeedback(null)}
            />
          </div>
        )}

        {filteredRequests.length === 0 ? (
          <div className="py-14 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F5EFE8] text-primary/70">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </div>
            <h3 className="mt-3 font-display text-lg text-on-surface">
              No prayer requests found
            </h3>
            <p className="mt-1 text-sm text-on-surface-muted">
              {filter === "all"
                ? "New community and private prayer intentions will appear here."
                : filter === "public"
                ? "There are no public prayer requests at the moment."
                : "There are no private intercession requests at the moment."}
            </p>
          </div>
        ) : (
          <div className="mt-2 divide-y divide-primary/12">
            <AnimatePresence initial={false}>
              {filteredRequests.map((req) => (
                <PrayerRequestItem
                  key={req.id}
                  request={req}
                  displayCount={prayedIds[req.id] ?? req.prayed_count}
                  hasPrayed={prayedIds[req.id] !== undefined}
                  justPrayed={Boolean(justPrayedIds[req.id])}
                  canManageSettings={canManageSettings}
                  pending={pendingById[req.id] ?? {}}
                  onPray={(origin) => handlePrayForRequest(req, origin)}
                  onToggleApproval={(origin) =>
                    handleToggleApproval(req, origin)
                  }
                  onDelete={(origin) => handleDeleteRequest(req, origin)}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
}
