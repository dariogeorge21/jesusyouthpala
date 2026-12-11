"use client";

import { useState } from "react";
import { SendIcon, ShieldCheckIcon } from "@/components/ui/Icons";

export function ContactFormPanel() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [enquiryType, setEnquiryType] = useState("joining");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const validateEmail = (value: string) => {
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
    setEmailError(
      valid ? null : "Please enter a valid email, e.g. name@example.com"
    );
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

  return (
    <div className="lg:col-span-6 lg:col-start-7 flex lg:justify-end">
      <div className="relative form-glass rounded-deck w-full max-w-[590px] min-h-[620px] p-6 sm:p-gutter-xl overflow-hidden">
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

        {!submittedName ? (
          <div className="relative z-10">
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
                <label
                  htmlFor="full-name"
                  className="block font-meta text-meta-sm font-medium text-on-surface mb-gutter-sm"
                >
                  Full Name
                </label>
                <input
                  id="full-name"
                  name="fullName"
                  type="text"
                  placeholder="Maria Joseph"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full h-[52px] rounded-xl bg-surface-container-low border border-primary/25 px-gutter-md font-body text-body-sm text-on-surface focus:border-primary focus:ring-4 focus:ring-warm-sand focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="email-address"
                  className="block font-meta text-meta-sm font-medium text-on-surface mb-gutter-sm"
                >
                  Email Address
                </label>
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
                  onBlur={() => {
                    if (email) validateEmail(email);
                  }}
                  aria-invalid={emailError ? "true" : "false"}
                  aria-describedby={emailError ? "email-error" : undefined}
                  required
                  className={`w-full h-[52px] rounded-xl bg-surface-container-low px-gutter-md font-body text-body-sm text-on-surface focus:ring-4 focus:ring-warm-sand focus:outline-none ${
                    emailError
                      ? "border-[1.5px] border-terracotta-live focus:border-terracotta-live"
                      : "border border-primary/25 focus:border-primary"
                  }`}
                />
                {emailError && (
                  <p
                    id="email-error"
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
                  </p>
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
                    className="w-full h-[52px] rounded-xl bg-surface-container-low border border-primary/25 px-gutter-md pr-10 font-body text-body-sm text-on-surface appearance-none focus:border-primary focus:ring-4 focus:ring-warm-sand focus:outline-none"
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
                    required
                    className="w-full bg-transparent border-0 p-0 font-body text-body-sm text-on-surface resize-none focus:ring-0 focus:outline-none"
                  />
                </div>
                <div className="mt-gutter-xs flex justify-end">
                  <span className="font-meta text-meta-sm text-on-surface-muted">
                    A few lines is plenty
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
          </div>
        ) : (
          <div className="relative z-10 min-h-[560px] flex flex-col items-start justify-center">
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
          </div>
        )}
      </div>
    </div>
  );
}
