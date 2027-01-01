"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteContactMessageAction,
  toggleContactMessageContactedAction,
} from "@/app/(admin)/actions";
import {
  CmsAnimatedRow,
  CmsFeedbackBanner,
  HoldConfirmButton,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import {
  emitCrudParticles,
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import { ContactSettingsForm } from "@/components/admin/ContactSettingsForm";
import type {
  ContactMessageRecord,
  ContactSettingsRecord,
} from "@/lib/cms/types";

type ContactFilter = "all" | "pending" | "contacted";
type ContactsTab = "responses" | "directory";

function formatIstDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ContactsManager({
  initialMessages,
  initialSettings,
}: {
  initialMessages: ContactMessageRecord[];
  initialSettings: ContactSettingsRecord;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ContactsTab>("responses");
  const [filter, setFilter] = useState<ContactFilter>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [, startTransition] = useTransition();

  const [optimisticMessages, applyOptimistic] = useOptimistic(
    initialMessages,
    (
      state: ContactMessageRecord[],
      action:
        | { type: "toggle"; id: string; contacted: boolean }
        | { type: "delete"; id: string }
    ) => {
      if (action.type === "delete") {
        return state.filter((m) => m.id !== action.id);
      }
      return state.map((m) =>
        m.id === action.id
          ? {
              ...m,
              contacted: action.contacted,
              status: action.contacted ? "read" : "new",
              contacted_at: action.contacted ? new Date().toISOString() : null,
            }
          : m
      );
    }
  );

  const handleToggleContacted = (
    item: ContactMessageRecord,
    origin?: ParticleOriginSnapshot | null
  ) => {
    const nextContacted = !item.contacted;
    setBusyId(item.id);
    setFeedback(null);

    startTransition(async () => {
      applyOptimistic({ type: "toggle", id: item.id, contacted: nextContacted });
      const res = await toggleContactMessageContactedAction(
        item.id,
        nextContacted
      );
      setBusyId((curr) => (curr === item.id ? null : curr));

      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }

      emitCrudParticles("update", origin);
      setFeedback({
        type: "ok",
        text: nextContacted
          ? `Marked ${item.full_name} as contacted.`
          : `Marked ${item.full_name} as uncontacted.`,
      });
      router.refresh();
    });
  };

  const handleDelete = (
    item: ContactMessageRecord,
    origin?: ParticleOriginSnapshot | null
  ) => {
    setBusyId(item.id);
    setFeedback(null);

    startTransition(async () => {
      applyOptimistic({ type: "delete", id: item.id });
      const res = await deleteContactMessageAction(item.id);
      setBusyId((curr) => (curr === item.id ? null : curr));

      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }

      emitCrudParticles("delete", origin);
      setFeedback({ type: "ok", text: `Deleted message from ${item.full_name}.` });
      router.refresh();
    });
  };

  const pendingCount = useMemo(
    () => optimisticMessages.filter((m) => !m.contacted).length,
    [optimisticMessages]
  );
  const contactedCount = useMemo(
    () => optimisticMessages.filter((m) => m.contacted).length,
    [optimisticMessages]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return optimisticMessages.filter((m) => {
      if (filter === "pending" && m.contacted) return false;
      if (filter === "contacted" && !m.contacted) return false;
      if (!q) return true;
      return (
        m.full_name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.enquiry_type.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [optimisticMessages, filter, search]);

  return (
    <div className="space-y-6">
      <div className="rounded-deck border border-primary/20 bg-soft-white/85 p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-primary/15 pb-5">
          <div>
            <span className="font-label text-label-xs uppercase text-on-surface-muted">
              COUNCIL INBOX · CONTACT RESPONSES
            </span>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl text-on-surface">
              Contacts
            </h1>
            <p className="mt-1 text-sm text-on-surface-muted">
              Review website enquiries and mark each response as contacted once
              your team replies.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="rounded-full bg-amber-50 border border-amber-300/70 px-3 py-1 font-label text-[11px] uppercase text-amber-900 tabular-nums">
              {pendingCount} Pending
            </span>
            <span className="rounded-full bg-emerald-50 border border-emerald-300/70 px-3 py-1 font-label text-[11px] uppercase text-emerald-900 tabular-nums">
              {contactedCount} Contacted
            </span>
          </div>
        </div>

        {/* Section switcher: Responses vs Directory Details */}
        <div className="mt-5 flex items-center gap-2 border-b border-primary/12 pb-4">
          {(
            [
              { key: "responses", label: "Responses", count: optimisticMessages.length },
              { key: "directory", label: "Directory Details" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-full px-4 py-1.5 font-label text-[11px] uppercase tracking-wide transition cursor-pointer ${
                  active
                    ? "bg-primary text-soft-white shadow-sm"
                    : "border border-primary/20 bg-soft-white text-on-surface-muted hover:text-on-surface hover:border-primary/40"
                }`}
              >
                {tab.label}
                {"count" in tab ? ` (${tab.count})` : ""}
              </button>
            );
          })}
        </div>

        {activeTab === "directory" ? (
          <div className="mt-5">
            <ContactSettingsForm initialSettings={initialSettings} />
          </div>
        ) : (
          <>
        <div className="mt-4">
          <CmsFeedbackBanner
            feedback={feedback}
            onDismiss={() => setFeedback(null)}
          />
        </div>

        {/* Controls */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter contact responses"
            className="inline-flex self-start rounded-xl border border-primary/18 bg-[#FAF7F2] p-1"
          >
            {(
              [
                { key: "all", label: "All", count: optimisticMessages.length },
                { key: "pending", label: "Pending", count: pendingCount },
                { key: "contacted", label: "Contacted", count: contactedCount },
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
                  className={`relative rounded-lg px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? "text-on-primary"
                      : "text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="contacts-filter-pill"
                      transition={{ type: "spring", stiffness: 520, damping: 36 }}
                      className="absolute inset-0 rounded-lg bg-primary shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 tabular-nums">
                    {tab.label} ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone…"
            aria-label="Search contact messages"
            className="w-full sm:w-64 h-10 rounded-xl border border-primary/20 bg-soft-white px-3.5 text-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        {/* Messages List */}
        {filtered.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-primary/25 bg-warm-off-white/60 py-14 px-6 text-center">
            <h2 className="font-display text-xl text-on-surface">
              No contact responses found
            </h2>
            <p className="mt-1 text-sm text-on-surface-muted">
              {optimisticMessages.length === 0
                ? "Messages submitted through the website contact form will appear here."
                : "Try adjusting your filter or search query."}
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-3.5">
            <AnimatePresence initial={false}>
              {filtered.map((item) => (
                <CmsAnimatedRow
                  key={item.id}
                  id={item.id}
                  pending={busyId === item.id}
                  className={`rounded-2xl border p-5 transition-colors ${
                    item.contacted
                      ? "border-emerald-700/20 bg-emerald-50/25"
                      : "border-primary/20 bg-soft-white"
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-title text-lg text-on-surface">
                          {item.full_name}
                        </h3>
                        <span className="rounded-full bg-warm-sand border border-primary/15 px-2.5 py-0.5 font-label text-[10px] uppercase text-on-surface">
                          {item.enquiry_type}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-label text-[10px] uppercase border ${
                            item.contacted
                              ? "bg-emerald-100/80 text-emerald-900 border-emerald-700/20"
                              : "bg-amber-50 text-amber-900 border-amber-400/50"
                          }`}
                        >
                          {item.contacted ? "Contacted" : "Pending"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-muted">
                        <a
                          href={`mailto:${item.email}`}
                          className="hover:text-on-surface underline underline-offset-4"
                        >
                          {item.email}
                        </a>
                        <a
                          href={`tel:${item.phone.replace(/\s+/g, "")}`}
                          className="hover:text-on-surface underline underline-offset-4 tabular-nums"
                        >
                          {item.phone}
                        </a>
                        <span className="tabular-nums">
                          {formatIstDateTime(item.created_at)}
                        </span>
                      </div>

                      <p className="text-sm text-on-surface leading-relaxed whitespace-pre-line">
                        {item.message}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={(e) =>
                          handleToggleContacted(
                            item,
                            snapshotElementCenter(e.currentTarget)
                          )
                        }
                        className={`cms-btn-press rounded-xl border px-3.5 py-2 font-label text-[11px] uppercase inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                          item.contacted
                            ? "border-primary/25 bg-soft-white text-on-surface-muted hover:text-on-surface"
                            : "border-emerald-700 bg-emerald-600 text-white hover:bg-emerald-700"
                        }`}
                      >
                        {item.contacted ? (
                          <span>Mark Pending</span>
                        ) : (
                          <>
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M5 13l4 4L19 7" />
                            </svg>
                            <span>Mark Contacted</span>
                          </>
                        )}
                      </button>

                      <HoldConfirmButton
                        label="Delete"
                        holdingLabel="Deleting"
                        pendingLabel="Deleting…"
                        ariaLabel={`Hold to delete message from ${item.full_name}`}
                        pending={busyId === item.id}
                        onConfirm={(origin) => handleDelete(item, origin)}
                      />
                    </div>
                  </div>
                </CmsAnimatedRow>
              ))}
            </AnimatePresence>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}
