"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { WeeklyScheduleModal } from "@/components/gatherings/WeeklyScheduleModal";
import { MaskHeading } from "@/components/motion/MaskHeading";
import { Reveal, RevealStaggerItem } from "@/components/motion/Reveal";
import { SectionIndex } from "@/components/motion/SectionIndex";
import { ClockIcon, MapPinIcon, UsersIcon } from "@/components/ui/Icons";
import {
  FEATURED_GATHERING,
  UPCOMING_GATHERINGS,
  WEEKLY_SCHEDULE,
} from "@/data/gatherings/data";
import type {
  FeaturedGathering,
  GatheringItem,
  WeeklyScheduleDay,
} from "@/data/gatherings/types";
import {
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_STAGGER,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

function computeLiveProgress(featured: FeaturedGathering): {
  status: "HAPPENING NOW" | "UP NEXT" | "NEXT GATHERING";
  ratio: number;
  timeNote: string;
} {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const startMin = featured.startMinutes;
  const endMin = featured.endMinutes;

  if (minutes >= startMin && minutes < endMin) {
    const elapsed = minutes - startMin;
    const remaining = endMin - minutes;
    const h = Math.floor(remaining / 60);
    const m = remaining % 60;
    return {
      status: "HAPPENING NOW",
      ratio: Math.min(1, Math.max(0.08, elapsed / (endMin - startMin))),
      timeNote: `${featured.dayName} · Ends in ${h > 0 ? `${h}h ` : ""}${m}m`,
    };
  }

  if (minutes < startMin && startMin - minutes <= 180) {
    const until = startMin - minutes;
    const h = Math.floor(until / 60);
    const m = until % 60;
    return {
      status: "UP NEXT",
      ratio: 0.15,
      timeNote: `${featured.dayName} · Starts in ${h > 0 ? `${h}h ` : ""}${m}m`,
    };
  }

  return {
    status: "HAPPENING NOW",
    ratio: 0.25,
    timeNote: `${featured.dayName} · ${featured.timeRangeLabel}`,
  };
}

export function GatheringsSection({
  featuredGathering = FEATURED_GATHERING,
  upcomingGatherings = UPCOMING_GATHERINGS,
  weeklySchedule = WEEKLY_SCHEDULE,
}: {
  featuredGathering?: FeaturedGathering;
  upcomingGatherings?: GatheringItem[];
  weeklySchedule?: WeeklyScheduleDay[];
}) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [liveState, setLiveState] = useState(() => ({
    status: "HAPPENING NOW" as "HAPPENING NOW" | "UP NEXT" | "NEXT GATHERING",
    ratio: 0.25,
    timeNote: `${featuredGathering.dayName} · ${featuredGathering.timeRangeLabel}`,
  }));
  const { prefersReducedMotion } = useMotionPrefs();

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setLiveState(computeLiveProgress(featuredGathering));
    });
    const id = window.setInterval(() => {
      setLiveState(computeLiveProgress(featuredGathering));
    }, 30000);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(id);
    };
  }, [featuredGathering]);

  return (
    <section id="gatherings" className="w-full editorial-bg">
      <div className="w-full px-5 md:px-12 lg:px-16 xl:px-20 py-[var(--spacing-section-py)]">
        {/* TOP HEADER ROW */}
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-lg items-end border-t border-primary/30 pt-gutter-md">
          <div className="lg:col-span-7">
            <SectionIndex
              target={4}
              label="GATHERINGS"
              className="font-label text-label-sm uppercase text-on-surface-muted"
            />
            <MaskHeading className="mt-gutter-md font-display text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] text-on-surface text-balance">
              Every week, <em className="italic">a place to belong.</em>
            </MaskHeading>
            <Reveal direction="up" delay={MOTION_STAGGER.default}>
              <p className="mt-gutter-sm font-body text-[16px] md:text-body-sm leading-[1.6] text-on-surface-muted max-w-[460px] text-pretty">
                See what&apos;s happening right now and the next three
                gatherings ahead—without digging through a full week.
              </p>
            </Reveal>
          </div>

          <Reveal
            direction="fade"
            delay={MOTION_STAGGER.default}
            className="lg:col-span-5 flex items-center lg:justify-end gap-gutter-md pb-1"
          >
            <Link
              href="/calendar"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-gutter-md bg-primary text-on-primary px-gutter-lg py-3 rounded-xs font-label text-label-md uppercase hover:bg-on-secondary transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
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
                <path d="M8 2v4" />
                <path d="M16 2v4" />
                <rect width="18" height="18" x="3" y="4" rx="2" />
                <path d="M3 10h18" />
              </svg>
              <span>Gathering Calendar</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </Reveal>
        </header>

        {/* 1. CURRENTLY HAPPENING (Featured Frosted Glass Card) */}
        <Reveal direction="up" delay={MOTION_STAGGER.default}>
          <article
            aria-label={`Happening Now: ${featuredGathering.title}`}
            className="featured-glass relative mt-gutter-xl w-full rounded-deck p-6 sm:p-8 flex flex-col gap-gutter-lg overflow-hidden"
          >
            <svg
              className="pointer-events-none absolute top-0 right-0 w-[220px] sm:w-[260px] h-[220px] sm:h-[260px] opacity-35"
              viewBox="0 0 260 260"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="215" cy="45" r="145" stroke="#FFFFFF" strokeWidth="1" />
              <circle cx="215" cy="45" r="95" stroke="#FFFFFF" strokeWidth="1" />
              <circle cx="215" cy="45" r="52" stroke="#FFFFFF" strokeWidth="1" />
            </svg>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="live-dot w-2 h-2 rounded-full bg-terracotta-live inline-block"
                  aria-hidden="true"
                />
                <AnimatePresence mode="wait">
                  <motion.span
                    key={liveState.status}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{
                      duration: prefersReducedMotion
                        ? MOTION_DURATIONS.reduced
                        : MOTION_DURATIONS.fast,
                      ease: MOTION_EASINGS.reveal,
                    }}
                    className="font-label text-label-sm uppercase text-on-surface font-semibold"
                  >
                    {liveState.status}
                  </motion.span>
                </AnimatePresence>
              </div>
              <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                {liveState.timeNote}
              </span>
            </div>

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-end">
              <div className="lg:col-span-7">
                <h3 className="font-display text-[32px] sm:text-display-md text-on-surface">
                  {featuredGathering.title}
                </h3>
                <div className="mt-gutter-md flex flex-wrap items-center gap-gutter-md font-meta text-meta-md text-on-surface-muted">
                  <span className="inline-flex items-center gap-gutter-xs">
                    <UsersIcon />
                    <span>{featuredGathering.team}</span>
                  </span>
                  <span
                    className="hidden sm:inline-block h-3.5 w-[1px] bg-primary/30"
                    aria-hidden="true"
                  />
                  <span className="inline-flex items-center gap-gutter-xs tabular-nums">
                    <ClockIcon />
                    <span>{featuredGathering.timeRangeLabel}</span>
                  </span>
                  <span
                    className="hidden sm:inline-block h-3.5 w-[1px] bg-primary/30"
                    aria-hidden="true"
                  />
                  <span className="inline-flex items-center gap-gutter-xs">
                    <MapPinIcon />
                    <span>{featuredGathering.venue}</span>
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row items-stretch sm:items-center lg:justify-end gap-3 sm:gap-gutter-lg">
                <button
                  type="button"
                  onClick={() => setCalendarOpen(true)}
                  className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 font-label text-label-sm uppercase text-on-surface border border-primary/35 sm:border-0 sm:border-b sm:border-primary/40 rounded-xs sm:rounded-none px-4 sm:px-0 pb-0.5 hover:border-primary cursor-pointer"
                >
                  <span>Gathering Details</span>
                  <span className="sm:hidden" aria-hidden="true">↗</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarOpen(true)}
                  aria-label={`Open ${featuredGathering.title} details`}
                  className="hidden sm:flex shrink-0 w-11 h-11 rounded-full bg-primary text-on-primary items-center justify-center text-base leading-none hover:bg-on-secondary transition-colors cursor-pointer"
                >
                  <span aria-hidden="true">↗</span>
                </button>
              </div>
            </div>

            <div
              className="relative z-10 w-full h-[1.5px] bg-primary/20 overflow-hidden"
              role="progressbar"
              aria-valuenow={Math.round(liveState.ratio * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Elapsed gathering time"
            >
              <motion.div
                className="w-full h-full bg-primary origin-left"
                initial={false}
                animate={{ scaleX: liveState.ratio }}
                transition={{
                  duration: prefersReducedMotion
                    ? MOTION_DURATIONS.reduced
                    : MOTION_DURATIONS.base,
                  ease: MOTION_EASINGS.reveal,
                }}
              />
            </div>
          </article>
        </Reveal>

        {/* 2. UP NEXT: ONLY THE NEXT 3 UPCOMING GATHERINGS */}
        <div className="mt-12 lg:mt-section-gap">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-gutter-md">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              UP NEXT · CHRONOLOGICAL
            </span>
            <span className="font-label text-label-sm uppercase text-on-surface-muted tabular-nums">
              NEXT 03 GATHERINGS
            </span>
          </div>

          {/* Mobile stacked day list (< md): 1/3 day column, 2/3 entry column */}
          <div className="md:hidden border-t border-b border-primary/30 divide-y divide-primary/30">
            {upcomingGatherings.map((gathering, idx) => {
              const isToday =
                idx === 0 ||
                gathering.dayOffsetLabel.toUpperCase().includes("TODAY");
              return (
                <button
                  key={gathering.id}
                  type="button"
                  onClick={() => setCalendarOpen(true)}
                  className={`w-full text-left py-4 px-2 grid grid-cols-12 gap-3 items-start active:bg-warm-sand/60 cursor-pointer ${
                    isToday ? "bg-warm-sand/40" : ""
                  }`}
                >
                  <div className="col-span-4 flex flex-col gap-1">
                    <span className="font-label text-label-xs uppercase text-on-surface font-medium tabular-nums">
                      {gathering.dayOffsetLabel}
                    </span>
                    <span className="font-label text-[11px] text-on-surface-muted tabular-nums">
                      {gathering.timeLabel}
                    </span>
                  </div>
                  <div className="col-span-8 flex flex-col gap-1.5 min-w-0">
                    <h4 className="font-headline text-[22px] leading-[1.15] text-on-surface">
                      {gathering.title}
                    </h4>
                    <span className="font-meta text-meta-sm text-on-surface-muted">
                      {gathering.team}
                    </span>
                    <span className="font-body text-[14px] text-on-surface-muted">
                      {gathering.location}
                    </span>
                    <span className="min-h-[44px] inline-flex items-center gap-1 font-label text-label-xs uppercase text-on-surface">
                      <span>Details</span>
                      <span aria-hidden="true">↗</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop 3-column grid (md+) */}
          <div className="hidden md:grid md:grid-cols-3 border-t border-b border-primary/30 divide-x divide-primary/30">
            {upcomingGatherings.map((gathering, idx) => {
              const isToday =
                idx === 0 ||
                gathering.dayOffsetLabel.toUpperCase().includes("TODAY");
              return (
                <RevealStaggerItem
                  key={gathering.id}
                  index={idx}
                  stagger={MOTION_STAGGER.default}
                >
                  <button
                    type="button"
                    onClick={() => setCalendarOpen(true)}
                    className={`agenda-row w-full text-left p-gutter-lg flex flex-col justify-between min-h-[210px] group cursor-pointer transition-colors duration-500 ${
                      isToday ? "bg-warm-sand/40" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-xs uppercase text-on-surface-muted tabular-nums">
                        {gathering.dayOffsetLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 font-label text-label-xs text-on-surface tabular-nums">
                        <ClockIcon
                          width="14"
                          height="14"
                          className="text-on-surface-muted"
                        />
                        <span>{gathering.timeLabel}</span>
                      </span>
                    </div>

                    <div className="my-gutter-md">
                      <h4 className="agenda-title font-headline text-headline-md text-on-surface">
                        {gathering.title}
                      </h4>
                      <span className="mt-1 inline-flex items-center gap-1.5 font-meta text-meta-sm text-on-surface-muted">
                        <UsersIcon width="14" height="14" />
                        <span>{gathering.team}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-gutter-sm border-t border-primary/15">
                      <span className="inline-flex items-center gap-1.5 font-body text-body-xs text-on-surface-muted">
                        <MapPinIcon width="14" height="14" />
                        <span>{gathering.location}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-label text-label-xs uppercase text-on-surface">
                        <span>Details</span>
                        <span
                          className="opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                          aria-hidden="true"
                        >
                          ↗
                        </span>
                      </span>
                    </div>
                  </button>
                </RevealStaggerItem>
              );
            })}
          </div>
        </div>

        {/* 3. COMPACT FOOTER CTA ROW */}
        <div className="mt-gutter-xl flex flex-wrap items-center justify-between gap-4">
          <span className="font-body text-body-xs text-on-surface-muted">
            Showing live &amp; next 3 upcoming gatherings · Monday–Sunday
            schedule available
          </span>
          <Link
            href="/calendar"
            className="inline-flex items-center gap-gutter-xs font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors cursor-pointer"
          >
            <span>Explore full Gathering Calendar</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      <WeeklyScheduleModal
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        weeklySchedule={weeklySchedule}
      />
    </section>
  );
}
