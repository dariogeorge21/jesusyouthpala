"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Win10Spinner } from "@/components/admin/CmsLoadingIndicator";
import {
  emitCrudParticles,
  snapshotElementCenter,
} from "@/components/ui/CrudParticles";
import { SendIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { CONTACT_ENQUIRY_TYPES } from "@/lib/cms/validation";
import {
  MOTION_DISTANCES,
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

type FieldKey = "fullName" | "email" | "phone" | "message";

type FieldErrors = Partial<Record<FieldKey, string>>;

function validateField(field: FieldKey, value: string): string | null {
  const trimmed = value.trim();
  if (field === "fullName") {
    if (!trimmed) return "Full name is required.";
    if (trimmed.length < 2) return "Enter at least 2 characters.";
    if (trimmed.length > 120) return "Name is too long.";
    return null;
  }
  if (field === "email") {
    if (!trimmed) return "Email address is required.";
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
      ? null
      : "Please enter a valid email, e.g. name@example.com";
  }
  if (field === "phone") {
    if (!trimmed) return "Mobile number is required.";
    const digits = trimmed.replace(/\D/g, "");
    if (!/^[+\d\s\-()]+$/.test(trimmed) || digits.length < 10 || digits.length > 15) {
      return "Enter a valid mobile number (10–15 digits).";
    }
    return null;
  }
  if (field === "message") {
    if (!trimmed) return "Message is required.";
    if (trimmed.length < 10) return "Please write at least 10 characters.";
    if (trimmed.length > 500) return "Message must be 500 characters or fewer.";
    return null;
  }
  return null;
}

function ErrorIcon() {
  return (
    <svg
      className="shrink-0 text-red-700"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  );
}

export function ContactFormPanel() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [enquiryType, setEnquiryType] = useState<string>(
    CONTACT_ENQUIRY_TYPES[0]
  );
  const [message, setMessage] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [formHighlighted, setFormHighlighted] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const submitBtnRef = useRef<HTMLButtonElement>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const { prefersReducedMotion } = useMotionPrefs();
  const [revealState, setRevealState] = useState<"idle" | "hidden" | "visible">(
    "idle"
  );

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
    if (
      el.getBoundingClientRect().top < window.innerHeight * 0.94 ||
      prefersReducedMotion
    ) {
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

  const setFieldError = (field: FieldKey, value: string) => {
    const err = validateField(field, value);
    setErrors((prev) => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
    return err;
  };

  const getFieldStateClass = (field: FieldKey, value: string) => {
    const hasErr = Boolean(errors[field]);
    const isValid =
      !hasErr && value.trim().length > 0 && validateField(field, value) === null;

    if (hasErr) {
      return `border-[1.5px] border-red-600/80 bg-red-50/45 focus:border-red-700 focus:ring-4 focus:ring-red-200/55 ${
        prefersReducedMotion ? "" : "cms-invalid-shimmer"
      }`;
    }
    if (isValid) {
      return "border-[1.5px] border-emerald-600/65 bg-emerald-50/35 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-200/45";
    }
    return "border border-primary/25 bg-surface-container-low focus:border-primary focus:ring-4 focus:ring-warm-sand";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const nextTouched: Partial<Record<FieldKey, boolean>> = {
      fullName: true,
      email: true,
      phone: true,
      message: true,
    };
    setTouched(nextTouched);

    const eName = setFieldError("fullName", fullName);
    const eEmail = setFieldError("email", email);
    const ePhone = setFieldError("phone", phone);
    const eMsg = setFieldError("message", message);

    if (eName || eEmail || ePhone || eMsg) {
      setShakeKey((k) => k + 1);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          enquiry_type: enquiryType,
          message: message.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.fieldErrors) {
          setErrors({
            fullName: data.fieldErrors.full_name?.[0],
            email: data.fieldErrors.email?.[0],
            phone: data.fieldErrors.phone?.[0],
            message: data.fieldErrors.message?.[0],
          });
        }
        setServerError(
          data?.error || "Could not send your message. Please try again."
        );
        setShakeKey((k) => k + 1);
        setSubmitting(false);
        return;
      }

      emitCrudParticles("create", snapshotElementCenter(submitBtnRef.current));
      const firstName = fullName.trim().split(" ")[0] || "friend";
      setSubmittedName(firstName);
    } catch {
      setServerError("Network error. Please check your connection and retry.");
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedName(null);
    setFullName("");
    setEmail("");
    setPhone("");
    setEnquiryType(CONTACT_ENQUIRY_TYPES[0]);
    setMessage("");
    setErrors({});
    setTouched({});
    setServerError(null);
  };

  const isHidden = revealState === "hidden";
  const hasAnyError =
    Boolean(serverError) || Object.keys(errors).length > 0;
  const allValid =
    !hasAnyError &&
    validateField("fullName", fullName) === null &&
    validateField("email", email) === null &&
    validateField("phone", phone) === null &&
    validateField("message", message) === null;

  return (
    <motion.div
      ref={panelRef}
      initial={false}
      animate={
        isHidden
          ? {
              opacity: 0,
              x: prefersReducedMotion ? 0 : MOTION_DISTANCES.revealOffset,
            }
          : { opacity: 1, x: 0 }
      }
      transition={{
        duration: prefersReducedMotion
          ? MOTION_DURATIONS.reduced
          : MOTION_DURATIONS.base,
        ease: MOTION_EASINGS.reveal,
      }}
      className="lg:col-span-6 lg:col-start-7 flex lg:justify-end"
    >
      <div
        className={`relative form-glass rounded-deck w-full min-h-[640px] p-6 sm:p-gutter-xl overflow-hidden transition-all duration-300 ${
          formHighlighted || submittedName
            ? "ring-2 ring-emerald-600/45 border border-emerald-700/70 shadow-[0_14px_34px_-12px_rgba(4,120,87,0.34)]"
            : hasAnyError
              ? "ring-2 ring-red-600/35 border border-red-600/55 shadow-[0_14px_34px_-12px_rgba(185,28,28,0.22)]"
              : allValid
                ? "ring-2 ring-emerald-600/30 border border-emerald-600/50"
                : ""
        }`}
      >
        {/* Subtle green shimmer sweep on focus highlight or success */}
        {(formHighlighted || submittedName) && !prefersReducedMotion && (
          <motion.span
            key={submittedName ? "success-shimmer" : "highlight-shimmer"}
            aria-hidden="true"
            initial={{ x: "-110%" }}
            animate={{ x: "130%" }}
            transition={{ duration: 1.05, repeat: 1, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-y-0 z-20 w-1/2 bg-[linear-gradient(110deg,transparent_0%,rgba(16,185,129,0.2)_50%,transparent_100%)]"
          />
        )}

        {/* Subtle red shimmer sweep on validation/server error */}
        {hasAnyError && !submittedName && !prefersReducedMotion && (
          <motion.span
            key={`err-shimmer-${shakeKey}`}
            aria-hidden="true"
            initial={{ x: "-110%" }}
            animate={{ x: "130%" }}
            transition={{ duration: 0.9, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-y-0 z-20 w-1/2 bg-[linear-gradient(110deg,transparent_0%,rgba(220,38,38,0.16)_50%,transparent_100%)]"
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
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }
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

              <AnimatePresence>
                {serverError && (
                  <motion.div
                    key={`srv-err-${shakeKey}`}
                    role="alert"
                    initial={
                      prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className={`mt-4 rounded-xl border border-red-700/35 bg-red-50/90 px-4 py-3 text-xs text-red-900 flex items-center gap-2 ${
                      prefersReducedMotion ? "" : "cms-invalid-shimmer"
                    }`}
                  >
                    <ErrorIcon />
                    <span>{serverError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.form
                key={`form-shake-${shakeKey}`}
                animate={
                  shakeKey > 0 && hasAnyError && !prefersReducedMotion
                    ? { x: [0, -3, 3, -2, 2, 0] }
                    : { x: 0 }
                }
                transition={{ duration: MOTION_DURATIONS.errorShake }}
                onSubmit={handleSubmit}
                className="mt-gutter-lg flex flex-col gap-5"
                noValidate
              >
                {/* Full Name */}
                <div>
                  <div className="flex items-center justify-between mb-gutter-sm">
                    <label
                      htmlFor="full-name"
                      className="block font-meta text-meta-sm font-medium text-on-surface"
                    >
                      Full Name
                    </label>
                    {!errors.fullName && fullName.trim().length >= 2 && (
                      <span className="font-meta text-[11px] font-medium text-emerald-700">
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
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (touched.fullName) setFieldError("fullName", e.target.value);
                      }}
                      onFocus={() => setFocusedField("fullName")}
                      onBlur={() => {
                        setFocusedField(null);
                        setTouched((t) => ({ ...t, fullName: true }));
                        if (fullName) setFieldError("fullName", fullName);
                      }}
                      aria-invalid={errors.fullName ? "true" : "false"}
                      required
                      className={`w-full h-[52px] rounded-xl px-gutter-md font-body text-[16px] text-on-surface focus:outline-none transition-colors ${getFieldStateClass("fullName", fullName)}`}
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
                  {errors.fullName && (
                    <p className="mt-1.5 flex items-center gap-1.5 font-meta text-xs text-red-800">
                      <ErrorIcon />
                      <span>{errors.fullName}</span>
                    </p>
                  )}
                </div>

                {/* Email & Mobile Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-gutter-sm">
                      <label
                        htmlFor="email-address"
                        className="block font-meta text-meta-sm font-medium text-on-surface"
                      >
                        Email Address
                      </label>
                      {!errors.email &&
                        email.trim() &&
                        validateField("email", email) === null && (
                          <span className="font-meta text-[11px] font-medium text-emerald-700">
                            Valid ✓
                          </span>
                        )}
                    </div>
                    <input
                      id="email-address"
                      name="email"
                      type="email"
                      placeholder="maria@example.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (touched.email) setFieldError("email", e.target.value);
                      }}
                      onFocus={() => setFocusedField("email")}
                      onBlur={() => {
                        setFocusedField(null);
                        setTouched((t) => ({ ...t, email: true }));
                        if (email) setFieldError("email", email);
                      }}
                      aria-invalid={errors.email ? "true" : "false"}
                      required
                      className={`w-full h-[52px] rounded-xl px-gutter-md font-body text-[15px] text-on-surface focus:outline-none transition-colors ${getFieldStateClass("email", email)}`}
                    />
                    {errors.email && (
                      <p className="mt-1.5 flex items-center gap-1.5 font-meta text-xs text-red-800">
                        <ErrorIcon />
                        <span>{errors.email}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-gutter-sm">
                      <label
                        htmlFor="mobile-number"
                        className="block font-meta text-meta-sm font-medium text-on-surface"
                      >
                        Mobile Number
                      </label>
                      {!errors.phone &&
                        phone.trim() &&
                        validateField("phone", phone) === null && (
                          <span className="font-meta text-[11px] font-medium text-emerald-700">
                            Valid ✓
                          </span>
                        )}
                    </div>
                    <input
                      id="mobile-number"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (touched.phone) setFieldError("phone", e.target.value);
                      }}
                      onFocus={() => setFocusedField("phone")}
                      onBlur={() => {
                        setFocusedField(null);
                        setTouched((t) => ({ ...t, phone: true }));
                        if (phone) setFieldError("phone", phone);
                      }}
                      aria-invalid={errors.phone ? "true" : "false"}
                      required
                      className={`w-full h-[52px] rounded-xl px-gutter-md font-body text-[15px] text-on-surface focus:outline-none transition-colors ${getFieldStateClass("phone", phone)}`}
                    />
                    {errors.phone && (
                      <p className="mt-1.5 flex items-center gap-1.5 font-meta text-xs text-red-800">
                        <ErrorIcon />
                        <span>{errors.phone}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Enquiry Type */}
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
                      {CONTACT_ENQUIRY_TYPES.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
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

                {/* Message */}
                <div>
                  <label
                    htmlFor="message-body"
                    className="block font-meta text-meta-sm font-medium text-on-surface mb-gutter-sm"
                  >
                    Message
                  </label>
                  <div
                    className={`relative rounded-xl p-gutter-md min-h-[140px] transition-colors ${getFieldStateClass("message", message)}`}
                  >
                    <textarea
                      id="message-body"
                      name="message"
                      rows={4}
                      maxLength={500}
                      placeholder="Enter your Message"
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (touched.message) setFieldError("message", e.target.value);
                      }}
                      onFocus={() => setFocusedField("message")}
                      onBlur={() => {
                        setFocusedField(null);
                        setTouched((t) => ({ ...t, message: true }));
                        if (message) setFieldError("message", message);
                      }}
                      aria-invalid={errors.message ? "true" : "false"}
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
                  <div className="mt-gutter-xs flex items-center justify-between gap-2">
                    {errors.message ? (
                      <span className="flex items-center gap-1.5 font-meta text-xs text-red-800">
                        <ErrorIcon />
                        <span>{errors.message}</span>
                      </span>
                    ) : (
                      <span
                        className={`font-meta text-meta-sm ${
                          message.trim().length >= 10
                            ? "text-emerald-700 font-medium"
                            : "text-on-surface-muted"
                        }`}
                      >
                        {message.trim().length >= 10
                          ? "Ready to send ✓"
                          : "A few lines is plenty"}
                      </span>
                    )}
                    <span className="font-meta text-meta-sm text-on-surface-muted tabular-nums shrink-0">
                      {message.length} / 500
                    </span>
                  </div>
                </div>

                <button
                  ref={submitBtnRef}
                  type="submit"
                  disabled={submitting}
                  className="cms-btn-press send-btn w-full h-14 rounded-xl bg-primary text-on-primary font-label text-label-md uppercase flex items-center justify-center gap-gutter-sm hover:bg-on-secondary transition-colors cursor-pointer disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {submitting ? (
                    <>
                      <Win10Spinner
                        size="sm"
                        className="text-on-primary"
                        label="Sending message"
                      />
                      <span>SENDING…</span>
                    </>
                  ) : (
                    <>
                      <span>SEND MESSAGE</span>
                      <SendIcon className="send-icon transition-transform duration-150" />
                    </>
                  )}
                </button>

                <p className="flex items-center gap-gutter-sm font-meta text-meta-sm text-on-surface-muted">
                  <ShieldCheckIcon className="shrink-0" />
                  <span>We’ll only use your details to reply to you.</span>
                </p>
              </motion.form>
            </motion.div>
          ) : (
            <motion.div
              key="contact-success"
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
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
              <motion.span
                initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
                className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-[0_8px_22px_-6px_rgba(5,150,105,0.45)]"
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M5 13l4 4L19 7"
                    initial={{ pathLength: prefersReducedMotion ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.36, ease: MOTION_EASINGS.reveal }}
                  />
                </svg>
              </motion.span>
              <h3 className="mt-gutter-lg font-headline text-headline-md text-on-surface">
                Thank you, {submittedName}.
              </h3>
              <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted max-w-[380px] text-pretty">
                Your message has been saved and is on its way to our team. We’ll
                reply within 2 days.
              </p>
              <button
                type="button"
                onClick={resetForm}
                className="cms-btn-press mt-gutter-xl font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors cursor-pointer"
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
