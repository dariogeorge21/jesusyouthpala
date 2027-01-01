"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SendIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import {
  MOTION_DISTANCES,
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

export function ContactFormPanel() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [enquiryType, setEnquiryType] = useState("joining");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [formHighlighted, setFormHighlighted] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const { prefersReducedMotion } = useMotionPrefs();
  const [revealState, setRevealState] = useState<"idle" | "hidden" | "visible">("idle");

  useEffect(() => {
    const onFocusContactForm = () => {
      const targetEl = panelRef.current ?? fullNameRef.current;
      targetEl?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
      });

      setFormHighlighted(true);
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = window.setTimeout(() => {
        setFormHighlighted(false);
        highlightTimerRef.current = null;
      }, 1900);

      window.setTimeout(
        () => {
          fullNameRef.current?.focus({ preventScroll: true });
        },
        prefersReducedMotion ? 20 : 420
      );
    };

    window.addEventListener("jy:focus-contact-form", onFocusContactForm);
    return () => {
      window.removeEventListener("jy:focus-contact-form", onFocusContactForm);
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.94 || prefersReducedMotion) {
      setRevealState("visible");
      return;
    }
    setRevealState("hidden");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealState("visible");
          observer.disconnect();
        }
      },
      { threshold: MOTION_VIEWPORT.threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const validateEmail = (value: string) => {
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
    setEmailError(
      valid ? null : "Please enter a valid email, e.g. name@example.com"
    );
    if (!valid) setShakeKey((k) => k + 1);
    return valid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmail(email)) return;
    if (!fullName.trim() || !message.trim()) return;

    setSubmitting(true);
    setTimeout(() => {
      const firstName = fullName.trim().split(" ")[0] || "friend";
      setSubmittedName(firstName);
      setSubmitting(false);
    }, 450);
  };

  const isHidden = revealState === "hidden";

  return (
    <motion.div
      ref={panelRef}
      initial={false}
      animate={
        isHidden
          ? { opacity: 0, x: prefersReducedMotion ? 0 : MOTION_DISTANCES.revealOffset }
          : { opacity: 1, x: 0 }
      }
      transition={{
        duration: prefersReducedMotion ? MOTION_DURATIONS.reduced : MOTION_DURATIONS.base,
        ease: MOTION_EASINGS.reveal,
      }}
      className="lg:col-span-6 lg:col-start-7 flex lg:justify-end"
    >
      <div
        className={`relative form-glass rounded-deck w-full min-h-[620px] p-6 sm:p-gutter-xl overflow-hidden transition-all duration-300 ${
          formHighlighted
            ? "ring-2 ring-emerald-600/45 border border-emerald-700/70 shadow-[0_14px_34px_-12px_rgba(4,120,87,0.38)]"
            : ""
        }`}
      >
        {formHighlighted && !prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            initial={{ x: "-110%" }}
            animate={{ x: "130%" }}
            transition={{ duration: 1.05, repeat: 1, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-y-0 z-20 w-1/2 bg-[linear-gradient(110deg,transparent_0%,rgba(16,185,129,0.2)_50%,transparent_100%)]"
          />
        )}
        <svg
          className="pointer-events-none absolute -top-20 -right-20 w-72 h-72"
          viewBox="0 0 280 280"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="140"
            cy="140"
            r="76"
            stroke="#6F4E37"
            strokeOpacity="0.08"
            strokeWidth="1"
          />
          <circle
            cx="140"
            cy="140"
            r="112"
            stroke="#6F4E37"
            strokeOpacity="0.06"
            strokeWidth="1"
          />
          <circle
            cx="140"
            cy="140"
            r="138"
            stroke="#6F4E37"
            strokeOpacity="0.045"
            strokeWidth="1"
          />
        </svg>

        <AnimatePresence mode="wait">
          {!submittedName ? (
            <motion.div
              key="contact-form"
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -8 }
              }
              transition={{
                duration: prefersReducedMotion
                  ? MOTION_DURATIONS.reduced
                  : MOTION_DURATIONS.fast,
                ease: MOTION_EASINGS.reveal,
              }}
              className="relative z-10"
            >
              <h3 className="font-headline text-headline-md text-on-surface">
                Send us a message
              </h3>
              <p className="mt-gutter-xs font-meta text-meta-sm text-on-surface-muted">
                All fields are required
              </p>

              <form
                onSubmit={handleSubmit}
                className="mt-gutter-lg flex flex-col gap-5"
                noValidate
              >
                <div>
                  <div className="flex items-center justify-between mb-gutter-sm">
                    <label
                      htmlFor="full-name"
                      className="block font-meta text-meta-sm font-medium text-on-surface"
                    >
                      Full Name
                    </label>
                    {fullName.trim().length >= 2 && (
                      <span className="font-meta text-[11px] font-medium text-success-ink">
                        Looks good ✓
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      ref={fullNameRef}
                      id="full-name"
                      name="fullName"
                      type="text"
                      placeholder="Maria Joseph"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      onFocus={() => setFocusedField("fullName")}
                      onBlur={() => setFocusedField(null)}
                      required
                      className="w-full h-[52px] rounded-xl bg-surface-container-low border border-primary/25 px-gutter-md font-body text-[16px] text-on-surface focus:border-primary focus:ring-4 focus:ring-warm-sand focus:outline-none"
                    />
                    <motion.span
                      className="pointer-events-none absolute left-3 right-3 bottom-0 h-[1.5px] bg-primary origin-left"
                      initial={false}
                      animate={{ scaleX: focusedField === "fullName" ? 1 : 0 }}
                      transition={{
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : MOTION_DURATIONS.fast,
                        ease: MOTION_EASINGS.reveal,
                      }}
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-gutter-sm">
                    <label
                      htmlFor="email-address"
                      className="block font-meta text-meta-sm font-medium text-on-surface"
                    >
                      Email Address
                    </label>
                    {!emailError && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && (
                      <span className="font-meta text-[11px] font-medium text-success-ink">
                        Valid email ✓
                      </span>
                    )}
                  </div>
                  <motion.div
                    key={shakeKey}
                    className="relative"
                    animate={
                      shakeKey > 0 && emailError && !prefersReducedMotion
                        ? { x: [0, -2, 2, -2, 2, -2, 2, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: MOTION_DURATIONS.errorShake }}
                  >
                    <input
                      id="email-address"
                      name="email"
                      type="email"
                      placeholder="maria@example.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (emailError) validateEmail(e.target.value);
                      }}
                      onFocus={() => setFocusedField("email")}
                      onBlur={() => {
                        setFocusedField(null);
                        if (email) validateEmail(email);
                      }}
                      aria-invalid={emailError ? "true" : "false"}
                      aria-describedby={emailError ? "email-error" : undefined}
                      required
                      className={`w-full h-[52px] rounded-xl bg-surface-container-low px-gutter-md font-body text-[16px] text-on-surface focus:ring-4 focus:ring-warm-sand focus:outline-none ${
                        emailError
                          ? "border-[1.5px] border-terracotta-live focus:border-terracotta-live"
                          : "border border-primary/25 focus:border-primary"
                      }`}
                    />
                    <motion.span
                      className="pointer-events-none absolute left-3 right-3 bottom-0 h-[1.5px] bg-primary origin-left"
                      initial={false}
                      animate={{ scaleX: focusedField === "email" ? 1 : 0 }}
                      transition={{
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : MOTION_DURATIONS.fast,
                        ease: MOTION_EASINGS.reveal,
                      }}
                      aria-hidden="true"
                    />
                  </motion.div>
                  {emailError && (
                    <motion.p
                      id="email-error"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : MOTION_DURATIONS.fast,
                      }}
                      className="mt-gutter-sm flex items-center gap-gutter-xs font-meta text-meta-sm text-on-surface"
                    >
                    <svg
                      className="shrink-0 text-terracotta-live"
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
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" x2="12" y1="8" y2="12" />
                      <line x1="12" x2="12.01" y1="16" y2="16" />
                    </svg>
                    <span>{emailError}</span>
                  </motion.p>
                )}
              </div>

              <div>
                <label
                  htmlFor="enquiry-type"
                  className="block font-meta text-meta-sm font-medium text-on-surface mb-gutter-sm"
                >
                  Enquiry Type
                </label>
                <div className="relative">
                  <select
                    id="enquiry-type"
                    name="enquiryType"
                    value={enquiryType}
                    onChange={(e) => setEnquiryType(e.target.value)}
                    className="w-full h-[52px] rounded-xl bg-surface-container-low border border-primary/25 px-gutter-md pr-10 font-body text-[16px] text-on-surface appearance-none focus:border-primary focus:ring-4 focus:ring-warm-sand focus:outline-none"
                  >
                    <option value="general">General enquiry</option>
                    <option value="joining">Joining a team</option>
                    <option value="events">Events &amp; programmes</option>
                    <option value="prayer">Prayer &amp; pastoral care</option>
                    <option value="website">Website support</option>
                  </select>
                  <svg
                    className="pointer-events-none absolute right-gutter-md top-1/2 -translate-y-1/2 text-on-surface-muted"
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
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>
              </div>

              <div>
                <label
                  htmlFor="message-body"
                  className="block font-meta text-meta-sm font-medium text-on-surface mb-gutter-sm"
                >
                  Message
                </label>
                <div className="relative rounded-xl bg-surface-container-low border border-primary/25 focus-within:border-[1.5px] focus-within:border-primary focus-within:ring-4 focus-within:ring-warm-sand p-gutter-md min-h-[140px]">
                  <textarea
                    id="message-body"
                    name="message"
                    rows={4}
                    placeholder="Hi, I'm a college student in Pala and would love to know how to join the Campus Team…"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onFocus={() => setFocusedField("message")}
                    onBlur={() => setFocusedField(null)}
                    required
                    className="w-full bg-transparent border-0 p-0 font-body text-[16px] text-on-surface resize-none focus:ring-0 focus:outline-none"
                  />
                  <motion.span
                    className="pointer-events-none absolute left-3 right-3 bottom-0 h-[1.5px] bg-primary origin-left"
                    initial={false}
                    animate={{ scaleX: focusedField === "message" ? 1 : 0 }}
                    transition={{
                      duration: prefersReducedMotion
                        ? MOTION_DURATIONS.reduced
                        : MOTION_DURATIONS.fast,
                      ease: MOTION_EASINGS.reveal,
                    }}
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-gutter-xs flex items-center justify-between">
                  <span
                    className={`font-meta text-meta-sm ${
                      message.trim().length >= 10
                        ? "text-success-ink"
                        : "text-on-surface-muted"
                    }`}
                  >
                    {message.trim().length >= 10
                      ? "Ready to send ✓"
                      : "A few lines is plenty"}
                  </span>
                  <span className="font-meta text-meta-sm text-on-surface-muted tabular-nums">
                    {message.length} / 500
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="send-btn w-full h-14 rounded-xl bg-primary text-on-primary font-label text-label-md uppercase flex items-center justify-center gap-gutter-sm hover:bg-on-secondary transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span>{submitting ? "SENDING…" : "SEND MESSAGE"}</span>
                <SendIcon className="send-icon transition-transform duration-150" />
              </button>

              <p className="flex items-center gap-gutter-sm font-meta text-meta-sm text-on-surface-muted">
                <ShieldCheckIcon className="shrink-0" />
                <span>
                  We’ll only use your details to reply to you. Protected against
                  spam.
                </span>
              </p>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="contact-success"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion
                ? MOTION_DURATIONS.reduced
                : MOTION_DURATIONS.base,
              ease: MOTION_EASINGS.reveal,
            }}
            className="relative z-10 min-h-[560px] flex flex-col items-start justify-center"
          >
            <svg
              className="text-on-surface"
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <h3 className="mt-gutter-lg font-headline text-headline-md text-on-surface">
              Thank you, {submittedName}.
            </h3>
            <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted max-w-[380px] text-pretty">
              Your message is on its way. We’ll reply within 2 days.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmittedName(null);
                setMessage("");
              }}
              className="mt-gutter-xl font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors cursor-pointer"
            >
              Send another message
            </button>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
