"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { RevealStaggerItem } from "@/components/motion/Reveal";
import { HoldToPrayFingerprint } from "@/components/prayer/HoldToPrayFingerprint";
import {
  emitCrudParticles,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import {
  HandHeartIcon,
  SendIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import type { PrayerIntention } from "@/data/prayer/types";
import type { PrayerRequestRecord } from "@/lib/cms/types";
import { MOTION_DURATIONS, MOTION_STAGGER } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recently";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

const DEFAULT_REASSURANCE =
  "Our Intercession Team prays for every request. Shared intentions are moderated.";

export function PrayerIntentionsPanel({
  initialIntentions,
}: {
  initialIntentions?: PrayerRequestRecord[];
}) {
  const mappedInitial: PrayerIntention[] = (initialIntentions ?? []).map(
    (item) => ({
      id: item.id,
      author: item.author_name,
      timeAgo: formatShortDate(item.created_at),
      text: item.request_text,
      count: item.prayed_count,
      prayed: false,
    })
  );

  const [intentionText, setIntentionText] = useState("");
  const [privacy, setPrivacy] = useState<"community" | "team">("community");
  const [submitting, setSubmitting] = useState(false);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [submitSucceeded, setSubmitSucceeded] = useState(false);
  const [isErasing, setIsErasing] = useState(false);
  const [reassuranceMsg, setReassuranceMsg] = useState(DEFAULT_REASSURANCE);
  const [inputHighlighted, setInputHighlighted] = useState(false);
  const inputBoxRef = useRef<HTMLDivElement | null>(null);
  const inputElRef = useRef<HTMLInputElement | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const eraseDelayRef = useRef<number | null>(null);
  const eraseIntervalRef = useRef<number | null>(null);
  const [intentions, setIntentions] =
    useState<PrayerIntention[]>(mappedInitial);
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);
  const { prefersReducedMotion } = useMotionPrefs();

  const clearTypewriteTimers = () => {
    if (eraseDelayRef.current !== null) {
      window.clearTimeout(eraseDelayRef.current);
      eraseDelayRef.current = null;
    }
    if (eraseIntervalRef.current !== null) {
      window.clearInterval(eraseIntervalRef.current);
      eraseIntervalRef.current = null;
    }
  };

  useEffect(() => {
    const onFocusPrayerInput = () => {
      const targetBox = inputBoxRef.current ?? inputElRef.current;
      targetBox?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
      });

      setInputHighlighted(true);
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = window.setTimeout(() => {
        setInputHighlighted(false);
        highlightTimerRef.current = null;
      }, 1900);

      window.setTimeout(
        () => {
          inputElRef.current?.focus({ preventScroll: true });
        },
        prefersReducedMotion ? 20 : 420
      );
    };

    window.addEventListener("jy:focus-prayer-input", onFocusPrayerInput);
    return () => {
      window.removeEventListener("jy:focus-prayer-input", onFocusPrayerInput);
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      clearTypewriteTimers();
    };
  }, [prefersReducedMotion]);

  const showSuccessAndTypewriteAway = (fullMessage: string) => {
    clearTypewriteTimers();
    setSubmitFailed(false);
    setSubmitSucceeded(true);
    setIsErasing(false);
    setReassuranceMsg(fullMessage);

    eraseDelayRef.current = window.setTimeout(() => {
      if (prefersReducedMotion) {
        setSubmitSucceeded(false);
        setReassuranceMsg(DEFAULT_REASSURANCE);
        return;
      }

      setIsErasing(true);
      let remaining = fullMessage.length;
      eraseIntervalRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearTypewriteTimers();
          setIsErasing(false);
          setSubmitSucceeded(false);
          setReassuranceMsg(DEFAULT_REASSURANCE);
          return;
        }
        setReassuranceMsg(fullMessage.slice(0, remaining));
      }, 22);
    }, 3600);
  };

  const submitIntention = async () => {
    const trimmed = intentionText.trim();
    if (!trimmed || submitting) return;

    clearTypewriteTimers();
    setIsErasing(false);
    setSubmitSucceeded(false);
    setSubmitting(true);
    setSubmitFailed(false);
    try {
      const res = await fetch("/api/prayer-corner/intentions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author_name: "You",
          request_text: trimmed,
          visibility: privacy === "community" ? "public" : "private",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitFailed(true);
        setReassuranceMsg(
          json.error ?? "Unable to save intention right now. Please try again."
        );
        return;
      }

      if (privacy === "community") {
        const created = json.intention;
        setIntentions((prev) => [
          {
            id: created?.id ?? `int-${Date.now()}`,
            author: created?.author_name ?? "You",
            timeAgo: "Just now",
            text: trimmed,
            count: created?.prayed_count ?? 1,
            prayed: true,
          },
          ...prev.slice(0, 5),
        ]);
        showSuccessAndTypewriteAway(
          "Thank you. Your intention has been shared and held in prayer."
        );
      } else {
        showSuccessAndTypewriteAway(
          "Thank you. Your intention has been sent privately to our Intercession Team."
        );
      }
      emitCrudParticles("create", submitBtnRef.current);
      setIntentionText("");
    } catch {
      setSubmitFailed(true);
      setReassuranceMsg("Network error submitting your prayer request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleIntentionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitIntention();
  };

  const togglePrayed = async (
    id: string,
    origin?: ParticleOriginSnapshot | null
  ) => {
    setIntentions((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, prayed: true, count: item.count + 1 }
          : item
      )
    );

    try {
      const res = await fetch("/api/prayer-corner/amen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        throw new Error("Amen update failed");
      }
      emitCrudParticles("update", origin);
    } catch {
      setIntentions((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, count: Math.max(0, item.count - 1) }
            : item
        )
      );
    }
  };

  return (
    <div className="lg:col-span-5 lg:col-start-8 flex flex-col">
      {/* (a) INLINE REQUEST COMPOSER */}
      <div>
        <h3 className="font-headline text-headline-md text-on-surface">
          Share an intention
        </h3>

        <form
          onSubmit={handleIntentionSubmit}
          className="mt-gutter-lg flex flex-col gap-gutter-lg"
        >
          <div
            ref={inputBoxRef}
            className={`relative overflow-hidden flex items-center gap-gutter-sm border-b pb-gutter-sm transition-all duration-300 ${
              inputHighlighted
                ? "rounded-xl border border-emerald-700 bg-emerald-50/75 px-3 py-2.5 ring-2 ring-emerald-600/35 shadow-[0_8px_24px_-12px_rgba(4,120,87,0.45)]"
                : "border-primary/30 focus-within:border-primary"
            }`}
          >
            {inputHighlighted && !prefersReducedMotion && (
              <motion.span
                aria-hidden="true"
                initial={{ x: "-110%" }}
                animate={{ x: "130%" }}
                transition={{ duration: 1.05, repeat: 1, ease: "easeInOut" }}
                className="pointer-events-none absolute inset-y-0 w-1/2 bg-[linear-gradient(110deg,transparent_0%,rgba(16,185,129,0.24)_50%,transparent_100%)]"
              />
            )}
            <svg
              className={`relative z-10 shrink-0 transition-colors ${
                inputHighlighted ? "text-emerald-800" : "text-on-surface-muted"
              }`}
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12.67 19a2 2 0 0 0 1.416-.588l6.154-6.172a6 6 0 0 0-8.49-8.49L5.586 9.914A2 2 0 0 0 5 11.328V18a1 1 0 0 0 1 1z" />
              <path d="M16 8 2 22" />
              <path d="M17.5 15H9" />
            </svg>
            <label htmlFor="intention-input" className="sr-only">
              What would you like us to pray for?
            </label>
            <input
              ref={inputElRef}
              id="intention-input"
              type="text"
              maxLength={400}
              value={intentionText}
              onChange={(e) => setIntentionText(e.target.value)}
              placeholder="What would you like us to pray for?"
              aria-describedby="intention-counter"
              className="relative z-10 w-full bg-transparent border-0 p-0 font-body text-[16px] text-on-surface placeholder:text-on-surface-muted focus:ring-0 focus:outline-none"
            />
            {intentionText.trim().length >= 5 && (
              <span className="font-meta text-xs font-medium text-success-ink shrink-0">
                ✓
              </span>
            )}
          </div>

          <div
            id="intention-counter"
            className="-mt-3 flex items-center justify-between text-[11px] font-meta text-on-surface-muted"
          >
            <span>
              {intentionText.trim().length >= 5
                ? "Ready to share in prayer"
                : "Share a brief intention"}
            </span>
            <span className="tabular-nums">{intentionText.length} / 400</span>
          </div>

          <fieldset className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1 sm:gap-gutter-lg">
            <legend className="sr-only">Intention visibility</legend>
            <label className="min-h-[48px] inline-flex items-center gap-gutter-sm cursor-pointer font-body text-[16px] sm:text-body-xs text-on-surface">
              <input
                type="radio"
                name="privacy"
                value="community"
                checked={privacy === "community"}
                onChange={() => setPrivacy("community")}
                className="w-5 h-5 accent-primary"
              />
              <span>Share with the community</span>
            </label>
            <label className="min-h-[48px] inline-flex items-center gap-gutter-sm cursor-pointer font-body text-[16px] sm:text-body-xs text-on-surface-muted">
              <input
                type="radio"
                name="privacy"
                value="team"
                checked={privacy === "team"}
                onChange={() => setPrivacy("team")}
                className="w-5 h-5 accent-primary"
              />
              <span>Only the Intercession Team</span>
            </label>
          </fieldset>

          <button
            ref={submitBtnRef}
            type="submit"
            disabled={submitting}
            className={`cms-btn-press w-full h-[52px] rounded-xl bg-primary text-on-primary font-label text-label-md uppercase flex items-center justify-center gap-gutter-sm hover:bg-on-secondary transition-colors cursor-pointer disabled:opacity-65 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
              submitting ? "cms-btn-shimmer" : ""
            }`}
          >
            <span>{submitting ? "SUBMITTING…" : "SUBMIT A PRAYER REQUEST"}</span>
            <SendIcon />
          </button>

          <div
            role={submitSucceeded || submitFailed ? "status" : undefined}
            aria-live="polite"
            className={`flex items-start justify-between gap-gutter-sm font-meta text-meta-sm text-pretty transition-colors duration-300 ${
              submitFailed
                ? "text-error-ink font-medium"
                : submitSucceeded
                  ? "text-emerald-900 font-medium"
                  : "text-on-surface-muted"
            }`}
          >
            <p className="flex items-start gap-gutter-sm">
              <ShieldCheckIcon
                className={`shrink-0 mt-0.5 ${
                  submitSucceeded ? "text-emerald-800" : ""
                }`}
              />
              <span>
                {reassuranceMsg}
                {isErasing && (
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block h-[1em] w-[1.5px] translate-y-[2px] bg-emerald-800 animate-pulse"
                  />
                )}
              </span>
            </p>
            {submitFailed && (
              <button
                type="button"
                onClick={() => void submitIntention()}
                className="cms-btn-press shrink-0 rounded-lg bg-error-ink text-white px-2.5 py-1 font-label text-[10px] uppercase cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        </form>
      </div>

      {/* (b) INTENTIONS LIST */}
      <div className="mt-12 lg:mt-section-gap">
        <div className="flex items-baseline justify-between gap-gutter-md pb-gutter-md">
          <h3 className="font-headline text-headline-md text-on-surface">
            Pray for others
          </h3>
          <span className="font-label text-label-sm uppercase text-on-surface-muted shrink-0">
            RECENT INTENTIONS
          </span>
        </div>

        <div className="border-t border-primary/25 divide-y divide-primary/25">
          {intentions.map((item, idx) => (
            <RevealStaggerItem
              key={item.id}
              index={idx}
              stagger={MOTION_STAGGER.intentions}
            >
              <article
                className={`px-gutter-md py-gutter-md transition-colors ${
                  item.prayed ? "bg-warm-sand/60" : ""
                }`}
              >
                <span className="font-label text-label-sm uppercase text-on-surface-muted">
                  {item.author} · {item.timeAgo}
                </span>
                <p className="mt-gutter-xs font-body text-body-sm text-on-surface text-pretty">
                  {item.text}
                </p>
                <div className="mt-gutter-sm flex items-center justify-between gap-4">
                  <div className="inline-flex items-center gap-gutter-xs font-meta text-meta-sm text-on-surface-muted tabular-nums">
                    <motion.span
                      className="inline-flex text-primary"
                      animate={
                        item.prayed && !prefersReducedMotion
                          ? { scale: [1, 1.18, 1] }
                          : { scale: 1 }
                      }
                      transition={{ duration: MOTION_DURATIONS.fast }}
                    >
                      <HandHeartIcon filled={item.prayed} />
                    </motion.span>
                    <span
                      className={
                        item.prayed ? "text-emerald-900 font-medium" : ""
                      }
                    >
                      {item.count} prayed
                    </span>
                  </div>

                  <HoldToPrayFingerprint
                    prayed={item.prayed}
                    onComplete={(origin) => void togglePrayed(item.id, origin)}
                  />
                </div>
              </article>
            </RevealStaggerItem>
          ))}
        </div>
      </div>
    </div>
  );
}
