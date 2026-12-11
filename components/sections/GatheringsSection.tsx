"use client";

import { useState } from "react";
import { WeeklyScheduleModal } from "@/components/gatherings/WeeklyScheduleModal";
import { ClockIcon, MapPinIcon, UsersIcon } from "@/components/ui/Icons";
import { UPCOMING_GATHERINGS } from "@/lib/landing-data";

export function GatheringsSection() {
  const [calendarOpen, setCalendarOpen] = useState(false);

  return (
    <section id="gatherings" className="w-full editorial-bg">
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-16 xl:px-page-margin py-16 lg:py-top-space">
        {/* TOP HEADER ROW */}
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-lg items-end border-t border-primary/30 pt-gutter-md">
          <div className="lg:col-span-7">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              04 — GATHERINGS
            </span>
            <h2 className="mt-gutter-md font-display text-[36px] sm:text-display-md text-on-surface text-balance">
              Every week, <em className="italic">a place to belong.</em>
            </h2>
            <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted max-w-[460px] text-pretty">
              See what&apos;s happening right now and the next three gatherings
              ahead—without digging through a full week.
            </p>
          </div>

          <div className="lg:col-span-5 flex items-center lg:justify-end gap-gutter-md pb-1">
            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              className="inline-flex items-center gap-gutter-md bg-primary text-on-primary px-gutter-lg py-3.5 rounded-xs font-label text-label-md uppercase hover:bg-on-secondary transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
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
            </button>
          </div>
        </header>

        {/* 1. CURRENTLY HAPPENING (Featured Frosted Glass Card) */}
        <article
          aria-label="Happening Now: Praise & Worship Night"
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
              <span className="font-label text-label-sm uppercase text-on-surface font-semibold">
                HAPPENING NOW
              </span>
            </div>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
              Friday · Ends in 1h 30m
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-end">
            <div className="lg:col-span-7">
              <h3 className="font-display text-[32px] sm:text-display-md text-on-surface">
                Praise &amp; Worship Night
              </h3>
              <div className="mt-gutter-md flex flex-wrap items-center gap-gutter-md font-meta text-meta-md text-on-surface-muted">
                <span className="inline-flex items-center gap-gutter-xs">
                  <UsersIcon />
                  <span>Music Team</span>
                </span>
                <span
                  className="hidden sm:inline-block h-3.5 w-[1px] bg-primary/30"
                  aria-hidden="true"
                />
                <span className="inline-flex items-center gap-gutter-xs tabular-nums">
                  <ClockIcon />
                  <span>7:00 – 9:00 PM</span>
                </span>
                <span
                  className="hidden sm:inline-block h-3.5 w-[1px] bg-primary/30"
                  aria-hidden="true"
                />
                <span className="inline-flex items-center gap-gutter-xs">
                  <MapPinIcon />
                  <span>Parish Hall, Pala</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 flex items-center lg:justify-end gap-gutter-lg">
              <button
                type="button"
                onClick={() => setCalendarOpen(true)}
                className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary cursor-pointer"
              >
                <span>Gathering Details</span>
              </button>
              <button
                type="button"
                onClick={() => setCalendarOpen(true)}
                aria-label="Open Praise & Worship Night details"
                className="shrink-0 w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-base leading-none hover:bg-on-secondary transition-colors cursor-pointer"
              >
                <span aria-hidden="true">↗</span>
              </button>
            </div>
          </div>

          <div
            className="relative z-10 w-full h-[1.5px] bg-primary/20 overflow-hidden"
            role="progressbar"
            aria-valuenow={25}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Elapsed gathering time"
          >
            <div className="w-1/4 h-full bg-primary" />
          </div>
        </article>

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

          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-primary/30 divide-y md:divide-y-0 md:divide-x divide-primary/30">
            {UPCOMING_GATHERINGS.map((gathering) => (
              <button
                key={gathering.id}
                type="button"
                onClick={() => setCalendarOpen(true)}
                className="agenda-row text-left p-gutter-lg flex flex-col justify-between min-h-[210px] group cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-xs uppercase text-on-surface-muted tabular-nums">
                    {gathering.dayOffsetLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 font-label text-label-xs text-on-surface tabular-nums">
                    <ClockIcon width="14" height="14" className="text-on-surface-muted" />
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
                  <span className="font-label text-label-xs uppercase text-on-surface">
                    Details ↗
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 3. COMPACT FOOTER CTA ROW */}
        <div className="mt-gutter-xl flex flex-wrap items-center justify-between gap-4">
          <span className="font-body text-body-xs text-on-surface-muted">
            Showing live &amp; next 3 upcoming gatherings · Monday–Sunday
            schedule available
          </span>
          <button
            type="button"
            onClick={() => setCalendarOpen(true)}
            className="inline-flex items-center gap-gutter-xs font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors cursor-pointer"
          >
            <span>Explore full Gathering Calendar</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      <WeeklyScheduleModal
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
      />
    </section>
  );
}
