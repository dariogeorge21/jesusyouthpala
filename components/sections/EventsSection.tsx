"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MaskHeading } from "@/components/motion/MaskHeading";
import { Reveal } from "@/components/motion/Reveal";
import { SectionIndex } from "@/components/motion/SectionIndex";
import type { ActivityRecord, AnnouncementRecord } from "@/lib/cms/types";
import { MOTION_STAGGER } from "@/lib/motion/tokens";

const WARM_BLUR_DATA_URL =
  "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 10'%3E%3Crect width='16' height='10' fill='%23EDE3D8'/%3E%3C/svg%3E";

const MONTH_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function formatActivityDate(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  const day = String(dt.getUTCDate()).padStart(2, "0");
  const month = MONTH_SHORT[dt.getUTCMonth()] ?? "DEC";
  const year = dt.getUTCFullYear();
  const weekday = WEEKDAY_NAMES[dt.getUTCDay()] ?? "";
  return {
    day,
    month,
    monthYear: `${month} ${year}`,
    shortDate: `${day} ${month} ${year}`,
    weekday,
    fullDateLabel: `${day} ${month} ${year} · ${weekday.toUpperCase()}`,
  };
}

function formatTimeAgoLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  return `${String(dt.getUTCDate()).padStart(2, "0")} ${MONTH_SHORT[dt.getUTCMonth()] ?? "DEC"} ${dt.getUTCFullYear()}`;
}

export function EventsSection({
  activities,
  announcements,
}: {
  activities?: ActivityRecord[];
  announcements?: AnnouncementRecord[];
}) {
  const stories = (activities ?? []).map((act) => {
    const fmt = formatActivityDate(act.activity_date);
    return {
      id: act.id,
      day: fmt.day,
      monthYear: fmt.monthYear,
      shortDate: fmt.shortDate,
      weekday: fmt.weekday,
      fullDateLabel: fmt.fullDateLabel,
      title: act.title,
      summary: act.summary,
      description: act.description,
      imageSrc: act.image_url,
      imageAlt: act.image_alt,
    };
  });

  const notices = (announcements ?? []).map((ann) => {
    const fmt = formatActivityDate(ann.announced_date);
    return {
      id: ann.id,
      day: fmt.day,
      month: fmt.month,
      timeAgo: formatTimeAgoLabel(ann.announced_date),
      isNew: ann.is_new,
      title: ann.title,
      description: ann.description,
    };
  });

  const [expandedNoticeId, setExpandedNoticeId] = useState<string | null>(
    notices[1]?.id ?? notices[0]?.id ?? null
  );
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const leadStory = stories[0];
  const moreStories = stories.slice(1, 4);
  const newCount = notices.filter((item) => item.isNew).length;
  const storiesCount = stories.length;

  const openStory = (index: number, triggerEl?: HTMLElement | null) => {
    if (triggerEl) {
      lastTriggerRef.current = triggerEl;
    }
    const wrapped =
      ((index % storiesCount) + storiesCount) % storiesCount;
    setActiveStoryIndex(wrapped);
  };

  const closeStory = useCallback(() => {
    setActiveStoryIndex(null);
    if (lastTriggerRef.current) {
      lastTriggerRef.current.focus();
      lastTriggerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (activeStoryIndex === null) return;

    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeStory();
      } else if (e.key === "ArrowLeft") {
        setActiveStoryIndex((prev) =>
          prev === null ? 0 : (prev - 1 + storiesCount) % storiesCount
        );
      } else if (e.key === "ArrowRight") {
        setActiveStoryIndex((prev) =>
          prev === null ? 0 : (prev + 1) % storiesCount
        );
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [activeStoryIndex, closeStory, storiesCount]);

  const activeStory =
    activeStoryIndex !== null ? stories[activeStoryIndex] : null;

  return (
    <section id="activities" className="w-full editorial-bg">
      <div className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-16 xl:px-page-margin py-[var(--spacing-section-py)]">
        {/* HEADER ROW */}
        <header className="w-full border-t border-primary/30 pt-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionIndex
              target={5}
              label="ACTIVITIES & ANNOUNCEMENTS"
              className="font-label text-label-sm uppercase text-on-surface-muted"
            />
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              WHAT’S HAPPENING
            </span>
          </div>

          <div className="mt-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-md items-end">
            <div className="lg:col-span-8">
              <MaskHeading className="section-title-56 text-on-surface text-balance">
                Life at <em className="italic">Jesus Youth Pala</em>
              </MaskHeading>
              <Reveal direction="up" delay={MOTION_STAGGER.default}>
                <p className="mt-gutter-md font-body text-body-sm text-on-surface-muted max-w-[460px] text-pretty">
                  Stories from our community, and the news you need to know.
                </p>
              </Reveal>
            </div>

            <Reveal
              direction="fade"
              delay={MOTION_STAGGER.default}
              className="lg:col-span-4 flex lg:justify-end pb-1"
            >
              <Link
                href="/calendar"
                className="min-h-[44px] inline-flex items-center gap-gutter-md font-label text-label-sm uppercase text-on-surface hover:text-on-secondary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
              >
                <span>EXPLORE ALL ACTIVITIES</span>
                <span
                  className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-body-sm"
                  aria-hidden="true"
                >
                  ↗
                </span>
              </Link>
            </Reveal>
          </div>
        </header>

        {/* TWO ZONES: Left (8 cols) Activities + Right (4 cols) Announcements */}
        <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-y-12 lg:gap-x-12 items-start">
          {/* LEFT ZONE (Columns 1-8): ACTIVITIES */}
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between pb-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-px bg-primary" aria-hidden="true" />
                <span className="font-label text-label-sm uppercase text-on-surface">
                  ACTIVITIES
                </span>
              </div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                LATEST STORIES
              </span>
            </div>

            {/* LEAD STORY */}
            {leadStory ? (
              <article
                className="story-trigger cursor-pointer group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-3xl"
                tabIndex={0}
                role="button"
                aria-label={`Read story: ${leadStory.title}`}
                onClick={(e) => openStory(0, e.currentTarget)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openStory(0, e.currentTarget);
                  }
                }}
              >
                <div className="relative w-full h-[280px] sm:h-[380px] lg:h-[460px] rounded-3xl overflow-hidden bg-warm-sand">
                  {leadStory.imageSrc ? (
                    <Image
                      src={leadStory.imageSrc}
                      alt={leadStory.imageAlt}
                      fill
                      sizes="(max-width: 1023px) 100vw, 60vw"
                      placeholder="blur"
                      blurDataURL={WARM_BLUR_DATA_URL}
                      className="activity-photo-grade object-cover"
                    />
                  ) : null}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[15%] bg-gradient-to-t from-warm-off-white/45 to-transparent" />
                  <span
                    className="story-hover-circle absolute bottom-4 right-4 w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center text-body-sm"
                    aria-hidden="true"
                  >
                    ↗
                  </span>
                </div>

                <div className="mt-gutter-lg grid grid-cols-1 sm:grid-cols-8 gap-gutter-md sm:gap-gutter-lg items-start">
                  <div className="sm:col-span-2 sm:border-r border-primary/25 sm:pr-gutter-md flex sm:block items-baseline gap-3">
                    <div className="lead-day-56 text-on-surface tabular-nums">
                      {leadStory.day}
                    </div>
                    <div className="sm:mt-gutter-xs font-label text-label-sm uppercase text-on-surface-muted">
                      {leadStory.monthYear}
                    </div>
                    <div className="sm:mt-0.5 font-meta text-meta-sm text-on-surface-muted">
                      {leadStory.weekday}
                    </div>
                  </div>

                  <div className="sm:col-span-6">
                    <h3 className="story-title-link lead-title-34 text-on-surface">
                      {leadStory.title}
                    </h3>
                    <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted line-clamp-2 text-pretty">
                      {leadStory.summary}
                    </p>
                    <span className="mt-gutter-md inline-flex items-center gap-1.5 font-label text-label-sm uppercase text-on-surface">
                      <span>READ THE STORY</span>
                      <span aria-hidden="true">↗</span>
                    </span>
                  </div>
                </div>
              </article>
            ) : (
              <div className="rounded-3xl border border-primary/20 bg-warm-sand/30 p-10 text-center">
                <p className="font-body text-body-sm text-on-surface-muted">
                  No stories published yet. Check back soon.
                </p>
              </div>
            )}

            {/* MORE STORIES */}
            <div className="mt-14 border-t border-primary/30 pt-gutter-lg">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-start">
                {moreStories.map((story, idx) => {
                  const storyIdx = idx + 1;
                  return (
                    <article
                      key={story.id}
                      className="story-trigger cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-2xl"
                      tabIndex={0}
                      role="button"
                      aria-label={`Read story: ${story.title}`}
                      onClick={(e) => openStory(storyIdx, e.currentTarget)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openStory(storyIdx, e.currentTarget);
                        }
                      }}
                    >
                      <div className="relative w-full h-[200px] sm:h-[185px] rounded-2xl overflow-hidden bg-warm-sand">
                        <Image
                          src={story.imageSrc}
                          alt={story.imageAlt}
                          fill
                          sizes="(max-width: 639px) 100vw, 22vw"
                          placeholder="blur"
                          blurDataURL={WARM_BLUR_DATA_URL}
                          className="activity-photo-grade object-cover"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[15%] bg-gradient-to-t from-warm-off-white/45 to-transparent" />
                      </div>
                      <div className="mt-gutter-md">
                        <span className="font-label text-label-sm uppercase text-on-surface-muted block">
                          {story.shortDate}
                        </span>
                        <h4 className="story-title-link mt-1 font-title text-title-md text-on-surface line-clamp-2">
                          {story.title}
                        </h4>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT ZONE (Columns 9-12): ANNOUNCEMENTS */}
          <aside className="lg:col-span-4 lg:mt-8" aria-label="Announcements">
            <div className="announcements-glass relative rounded-deck p-6 sm:p-8 overflow-hidden">
              <svg
                className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 z-0"
                viewBox="0 0 200 200"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r="64"
                  stroke="#6F4E37"
                  strokeOpacity="0.10"
                  strokeWidth="1"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="92"
                  stroke="#6F4E37"
                  strokeOpacity="0.07"
                  strokeWidth="1"
                />
              </svg>

              {/* Panel Header */}
              <div className="relative z-10 flex items-baseline justify-between gap-gutter-sm pb-gutter-md border-b border-primary/25">
                <h3 className="panel-title-28 text-on-surface">Announcements</h3>
                <span className="inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap font-label text-label-sm uppercase text-on-surface-muted">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  <span>{newCount} NEW</span>
                </span>
              </div>

              {/* Announcement Rows */}
              <div className="relative z-10 divide-y divide-primary/25">
                {notices.map((item) => {
                  const isExpanded = expandedNoticeId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`notice-row py-gutter-md px-2 -mx-2 rounded-xl flex items-start gap-gutter-md ${
                        isExpanded ? "is-expanded" : ""
                      }`}
                    >
                      <div className="w-14 shrink-0 pt-0.5">
                        <div className="notice-day-32 text-on-surface tabular-nums">
                          {item.day}
                        </div>
                        <div className="mt-1 font-label text-label-xs uppercase text-on-surface-muted">
                          {item.month}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-muted">
                          {item.isNew && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>{item.timeAgo}</span>
                        </div>
                        <h4 className="mt-1 notice-title-19 text-on-surface line-clamp-2">
                          {item.title}
                        </h4>
                        <p
                          className={`mt-1 font-body text-body-xs ${
                            isExpanded
                              ? "text-on-surface text-pretty"
                              : "text-on-surface-muted line-clamp-2"
                          }`}
                        >
                          {item.description}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedNoticeId(isExpanded ? null : item.id)
                          }
                          aria-expanded={isExpanded}
                          className="mt-1.5 min-h-[44px] -my-2 inline-flex items-center gap-1 font-meta text-meta-sm text-on-surface hover:text-on-secondary cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded"
                        >
                          <span>{isExpanded ? "Show less" : "Read more"}</span>
                          <svg
                            className="text-on-surface-muted"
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
                            {isExpanded ? (
                              <path d="m18 15-6-6-6 6" />
                            ) : (
                              <path d="m6 9 6 6 6-6" />
                            )}
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Panel Footer */}
              <div className="relative z-10 mt-gutter-sm pt-gutter-md border-t border-primary/25">
                <Link
                  href="/calendar"
                  className="min-h-[44px] inline-flex items-center gap-1.5 font-label text-label-md uppercase text-on-surface hover:text-on-secondary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded"
                >
                  <span>ALL ANNOUNCEMENTS</span>
                  <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* STORY VIEW OVERLAY */}
      {activeStory && (
        <div
          id="story-modal"
          className="fixed inset-0 z-50 bg-warm-off-white/95 backdrop-blur-sm overflow-y-auto px-5 md:px-12 lg:px-page-margin py-12"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-story-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeStory();
          }}
        >
          <div className="max-w-[1000px] mx-auto">
            <div className="flex items-center justify-between border-b border-primary/25 pb-gutter-md">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                {activeStory.fullDateLabel}
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeStory}
                className="w-11 h-11 rounded-full border border-primary/30 flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                aria-label="Close story"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>

            <div className="mt-gutter-xl flex flex-col items-start">
              <div className="relative w-full h-[280px] sm:h-[420px] md:h-[520px] max-h-[70vh] rounded-3xl overflow-hidden bg-warm-sand/40">
                <Image
                  src={activeStory.imageSrc}
                  alt={activeStory.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 1000px"
                  className="object-contain"
                />
              </div>
              <h2
                id="modal-story-title"
                className="mt-gutter-xl modal-title-44 text-on-surface"
              >
                {activeStory.title}
              </h2>
              <p className="mt-gutter-md font-body text-body-lg text-on-surface max-w-[64ch] text-pretty">
                {activeStory.description}
              </p>
            </div>

            <div className="mt-12 pt-gutter-lg border-t border-primary/25 flex items-center justify-between">
              <button
                type="button"
                onClick={() => openStory((activeStoryIndex ?? 0) - 1)}
                className="min-h-[44px] font-label text-label-sm uppercase text-on-surface hover:text-on-secondary transition-colors cursor-pointer"
              >
                ‹ Previous story
              </button>
              <button
                type="button"
                onClick={() => openStory((activeStoryIndex ?? 0) + 1)}
                className="min-h-[44px] font-label text-label-sm uppercase text-on-surface hover:text-on-secondary transition-colors cursor-pointer"
              >
                Next story ›
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
