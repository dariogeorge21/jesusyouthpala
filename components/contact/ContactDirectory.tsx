"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { MailIcon, PhoneIcon } from "@/components/ui/Icons";
import type { ContactSettingsRecord } from "@/lib/cms/types";
import {
  MOTION_DISTANCES,
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

const FALLBACK_SETTINGS: ContactSettingsRecord = {
  general_email: "contact@jesusyouthpala.org",
  general_note: "Best for general questions · We usually reply within 2 days",
  director_label: "DIRECTOR",
  director_name: "Rev. Fr. Full Name",
  director_subtitle: "Spiritual guidance & pastoral matters",
  director_phone: "+91 98XXX XXXXX",
  director_email: "director@jesusyouthpala.org",
  director_photo_asset_id: null,
  director_photo_url: null,
  coordinator_label: "ZONAL COORDINATOR",
  coordinator_name: "Full Name",
  coordinator_subtitle: "Programmes, events & joining a team",
  coordinator_phone: "+91 98XXX XXXXX",
  coordinator_email: "coordinator@jesusyouthpala.org",
  coordinator_photo_asset_id: null,
  coordinator_photo_url: null,
  instagram_url: "https://instagram.com/jesusyouthpala",
  youtube_url: "https://youtube.com/@jesusyouthpala",
  facebook_url: "https://facebook.com/jesusyouthpala",
  whatsapp_url: "https://chat.whatsapp.com/jesusyouthpala",
};

function getInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "ZC";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function toTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function ContactDirectory({
  settings,
}: {
  settings?: ContactSettingsRecord;
}) {
  const data = settings ?? FALLBACK_SETTINGS;
  const socialChannels = [
    { label: "Instagram", href: data.instagram_url },
    { label: "YouTube", href: data.youtube_url },
    { label: "Facebook", href: data.facebook_url },
    { label: "WhatsApp", href: data.whatsapp_url },
  ].filter((item) => item.href.trim().length > 0);

  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { prefersReducedMotion } = useMotionPrefs();
  const [state, setState] = useState<"idle" | "hidden" | "visible">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.94 || prefersReducedMotion) {
      setState("visible");
      return;
    }
    setState("hidden");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setState("visible");
          observer.disconnect();
        }
      },
      { threshold: MOTION_VIEWPORT.threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const handleCopyEmail = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(data.general_email).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isHidden = state === "hidden";

  return (
    <motion.div
      ref={ref}
      initial={false}
      animate={
        isHidden
          ? { opacity: 0, x: prefersReducedMotion ? 0 : -MOTION_DISTANCES.revealOffset }
          : { opacity: 1, x: 0 }
      }
      transition={{
        duration: prefersReducedMotion ? MOTION_DURATIONS.reduced : MOTION_DURATIONS.base,
        ease: MOTION_EASINGS.reveal,
      }}
      className="lg:col-span-5 flex flex-col"
    >
      {/* (a) PRIMARY EMAIL */}
      <div>
        <div className="flex items-center gap-gutter-sm">
          <MailIcon className="text-on-surface-muted" />
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            GENERAL ENQUIRIES
          </span>
        </div>

        <div className="mt-gutter-md flex flex-wrap items-baseline gap-gutter-md">
          <a
            href={`mailto:${data.general_email}`}
            className="font-headline text-[24px] sm:text-headline-md text-on-surface border-b-2 border-primary pb-0.5 inline-flex items-baseline gap-gutter-xs hover:text-on-secondary transition-colors break-all"
          >
            <span>{data.general_email}</span>
            <span className="text-title-md" aria-hidden="true">
              ↗
            </span>
          </a>

          <button
            type="button"
            onClick={handleCopyEmail}
            className="min-h-[44px] px-2 inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer"
          >
            <svg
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
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </svg>
            <span>{copied ? "COPIED ✓" : "COPY"}</span>
          </button>
        </div>

        {data.general_note && (
          <p className="mt-gutter-md font-meta text-meta-sm text-on-surface-muted">
            {data.general_note}
          </p>
        )}
      </div>

      {/* (b) DIRECTOR */}
      <div className="mt-gutter-xl border-t border-primary/25 pt-10">
        <div className="flex flex-col md:flex-row items-start gap-gutter-lg">
          <div className="relative w-[120px] h-[150px] md:w-[150px] md:h-[188px] rounded-card bg-warm-sand shrink-0 overflow-hidden flex items-end justify-center">
            {data.director_photo_url ? (
              <Image
                src={data.director_photo_url}
                alt={data.director_name}
                fill
                sizes="(max-width: 768px) 120px, 150px"
                className="object-cover"
              />
            ) : (
              <svg
                className="w-full h-full"
                viewBox="0 0 150 188"
                fill="none"
                aria-hidden="true"
              >
                <rect width="150" height="188" fill="#EDE3D8" />
                <circle cx="75" cy="68" r="28" fill="#D9CBBF" />
                <path
                  d="M24 188C24 146 46.8 118 75 118C103.2 118 126 146 126 188H24Z"
                  fill="#D9CBBF"
                />
              </svg>
            )}
          </div>

          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              {data.director_label}
            </span>
            <h3 className="mt-gutter-xs font-headline text-headline-md text-on-surface">
              {data.director_name}
            </h3>
            {data.director_subtitle && (
              <p className="mt-gutter-xs font-body text-body-xs italic text-on-surface-muted">
                {data.director_subtitle}
              </p>
            )}

            <div className="mt-gutter-md flex flex-col gap-1 min-w-0">
              <a
                href={toTelHref(data.director_phone)}
                className="min-h-[44px] group inline-flex items-center gap-gutter-sm font-body text-[16px] md:text-body-xs text-on-surface hover:underline decoration-primary/60 underline-offset-4"
              >
                <PhoneIcon className="text-on-surface-muted group-hover:text-on-surface transition-colors shrink-0" />
                <span className="tabular-nums">{data.director_phone}</span>
              </a>

              <a
                href={`mailto:${data.director_email}`}
                className="min-h-[44px] group inline-flex items-center gap-gutter-sm font-body text-[16px] md:text-body-xs text-on-surface hover:underline decoration-primary/60 underline-offset-4 min-w-0"
              >
                <MailIcon className="text-on-surface-muted group-hover:text-on-surface transition-colors shrink-0" />
                <span className="truncate">{data.director_email}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* (c) ZONAL COORDINATOR */}
      <div className="mt-gutter-xl border-t border-primary/25 pt-gutter-xl">
        <div className="flex items-start gap-gutter-lg">
          <div className="relative w-16 h-16 rounded-full bg-warm-sand ring-2 ring-soft-white shrink-0 overflow-hidden flex items-center justify-center font-title text-title-md text-on-surface">
            {data.coordinator_photo_url ? (
              <Image
                src={data.coordinator_photo_url}
                alt={data.coordinator_name}
                fill
                sizes="64px"
                className="object-cover"
              />
            ) : (
              <span aria-hidden="true">
                {getInitials(data.coordinator_name)}
              </span>
            )}
          </div>

          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              {data.coordinator_label}
            </span>
            <h3 className="mt-gutter-xs font-title text-title-md text-on-surface">
              {data.coordinator_name}
            </h3>
            {data.coordinator_subtitle && (
              <p className="mt-gutter-xs font-body text-body-xs italic text-on-surface-muted">
                {data.coordinator_subtitle}
              </p>
            )}

            <div className="mt-gutter-md flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-sm">
              <a
                href={toTelHref(data.coordinator_phone)}
                className="group inline-flex items-center gap-gutter-sm font-meta text-meta-md text-on-surface hover:underline decoration-primary/60 underline-offset-4"
              >
                <PhoneIcon className="text-on-surface-muted group-hover:text-on-surface transition-colors shrink-0" />
                <span className="tabular-nums">{data.coordinator_phone}</span>
              </a>

              <a
                href={`mailto:${data.coordinator_email}`}
                className="group inline-flex items-center gap-gutter-sm font-meta text-meta-md text-on-surface hover:underline decoration-primary/60 underline-offset-4"
              >
                <MailIcon className="text-on-surface-muted group-hover:text-on-surface transition-colors shrink-0" />
                <span>{data.coordinator_email}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* (d) SOCIAL LINKS */}
      {socialChannels.length > 0 && (
        <div className="mt-gutter-xl border-t border-primary/25 pt-gutter-xl">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            FOLLOW ALONG
          </span>

          <div className="mt-gutter-md flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-sm">
            {socialChannels.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-gutter-xs font-body text-body-xs text-on-surface hover:underline decoration-primary/60 underline-offset-4"
              >
                <span>{social.label}</span>
                <span
                  className="text-on-surface-muted group-hover:text-on-surface"
                  aria-hidden="true"
                >
                  ↗
                </span>
              </a>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
