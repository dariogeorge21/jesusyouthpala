"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ClockIcon, MapPinIcon, UsersIcon } from "@/components/ui/Icons";
import {
  addDays,
  BASE_WEEK_MONDAY,
  CALENDAR_TEAM_FILTERS,
  downloadIcsEvents,
  formatDayMonthLong,
  formatIcsDay,
  formatWeekRangeLabel,
  WEEKLY_CALENDAR_DAYS,
} from "@/data/gatherings/data";
import type {
  CalendarDayTemplate,
  CalendarGathering,
  GatheringRecurrence,
} from "@/data/gatherings/types";

type TypeFilter = "all" | GatheringRecurrence;

function RepeatIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </svg>
  );
}

function StarIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function CalendarXIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
      <path d="m14 14-4 4" />
      <path d="m10 14 4 4" />
    </svg>
  );
}

function CalendarPlusIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
      <path d="M10 16h4" />
      <path d="M12 14v4" />
    </svg>
  );
}

function CalendarArrowUpIcon({ className = "" }: { className?: string }) {
  return (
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
      className={className}
    >
      <path d="M21 10V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h7" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
      <path d="M19 22v-6" />
      <path d="m22 19-3-3-3 3" />
    </svg>
  );
}

export function CalendarView({
  days = WEEKLY_CALENDAR_DAYS,
  teamFilters = [...CALENDAR_TEAM_FILTERS],
}: {
  days?: CalendarDayTemplate[];
  teamFilters?: string[];
}) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [subscribedWeek, setSubscribedWeek] = useState(false);

  const weekMonday = useMemo(
    () => addDays(BASE_WEEK_MONDAY, weekOffset * 7),
    [weekOffset]
  );

  const nextWeekMonday = useMemo(
    () => addDays(weekMonday, 7),
    [weekMonday]
  );

  const weekRangeLabel = useMemo(
    () => formatWeekRangeLabel(weekMonday, false),
    [weekMonday]
  );

  const nextWeekShortLabel = useMemo(
    () => formatWeekRangeLabel(nextWeekMonday, true),
    [nextWeekMonday]
  );

  const computedDays = useMemo(() => {
    return days.map((dayTemplate) => {
      const date = addDays(weekMonday, dayTemplate.dayOffset);
      const isCurrentWeekToday = weekOffset === 0 && Boolean(dayTemplate.isDefaultToday);

      const visibleGatherings = dayTemplate.gatherings.filter((item) => {
        // Special events only appear on the default week
        if (weekOffset !== 0 && item.type === "special") return false;
        const matchTeam = teamFilter === "all" || item.team === teamFilter;
        const matchType = typeFilter === "all" || item.type === typeFilter;
        return matchTeam && matchType;
      });

      const baseGatherings =
        weekOffset === 0
          ? dayTemplate.gatherings
          : dayTemplate.gatherings.filter((item) => item.type !== "special");

      return {
        ...dayTemplate,
        date,
        dateNumber: date.getDate(),
        dateLabel: formatDayMonthLong(date),
        icsDay: formatIcsDay(date),
        isToday: isCurrentWeekToday,
        baseGatherings,
        visibleGatherings,
      };
    });
  }, [days, weekMonday, weekOffset, teamFilter, typeFilter]);

  const handleAddSingleIcs = (
    gathering: CalendarGathering,
    icsDay: string
  ) => {
    const key = `${icsDay}-${gathering.id}`;
    setAddedIds((prev) => ({ ...prev, [key]: true }));
    downloadIcsEvents(
      [
        {
          title: gathering.title,
          day: icsDay,
          start: gathering.icsStart,
          end: gathering.icsEnd,
          location: gathering.venue,
        },
      ],
      `${gathering.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`
    );
  };

  const handleSubscribeAll = () => {
    const events = computedDays.flatMap((day) =>
      day.baseGatherings
        .filter((g) => !g.cancelledNote)
        .map((g) => ({
          title: g.title,
          day: day.icsDay,
          start: g.icsStart,
          end: g.icsEnd,
          location: g.venue,
        }))
    );

    if (events.length === 0) return;
    setSubscribedWeek(true);
    downloadIcsEvents(events, "jesus-youth-pala-weekly-schedule.ics");
  };

  const handleJumpToDay = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-16 xl:px-[120px] pt-10 md:pt-16">
      {/* 1. PAGE HEADER (compact, editorial) */}
      <section>
        <nav
          aria-label="Breadcrumb"
          className="font-label text-label-sm text-on-surface-muted flex items-center gap-gutter-sm"
        >
          <Link
            href="/"
            className="hover:text-on-surface border-b border-transparent hover:border-primary/40 transition-colors"
          >
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-on-surface">Gatherings</span>
        </nav>

        <div className="mt-gutter-md border-t border-primary/30 pt-gutter-md flex items-center justify-between gap-4">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            04 — GATHERINGS
          </span>
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            WEEKLY SCHEDULE
          </span>
        </div>

        <div className="mt-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-lg items-end">
          <div className="lg:col-span-7">
            <h1 className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-none tracking-[-1.5px] text-on-surface text-balance">
              This week at <em className="italic">Jesus Youth Pala</em>
            </h1>
            <p className="mt-gutter-md font-body text-body-sm text-on-surface-muted max-w-[520px] text-pretty">
              Every gathering, every day. Find your team, your time and your
              place, and come as you are.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col items-start lg:items-end gap-gutter-sm pb-1">
            <button
              type="button"
              onClick={handleSubscribeAll}
              className="inline-flex items-center gap-gutter-sm font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors cursor-pointer"
            >
              <CalendarArrowUpIcon className="text-on-surface-muted shrink-0" />
              <span>
                {subscribedWeek
                  ? "SUBSCRIBED (.ICS) ✓"
                  : "SUBSCRIBE TO CALENDAR ↗"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="font-meta text-meta-sm text-on-surface-muted hover:text-on-surface border-b border-transparent hover:border-primary/40 transition-colors cursor-pointer"
            >
              Download schedule (PDF)
            </button>
          </div>
        </div>
      </section>

      {/* 2. NOW / NEXT STRIP (the single glass element) */}
      <section aria-label="Up next gathering" className="mt-10 md:mt-12">
        <div className="now-next-glass rounded-3xl px-6 md:px-gutter-xl py-gutter-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-gutter-lg min-h-[112px]">
          {/* Left: Status + Gathering Name */}
          <div className="flex flex-col gap-gutter-xs shrink-0">
            <div className="inline-flex items-center gap-gutter-sm">
              <span
                className="w-2.5 h-2.5 rounded-full border-[1.5px] border-primary"
                aria-hidden="true"
              />
              <span className="font-label text-label-sm uppercase text-on-surface">
                UP NEXT
              </span>
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">
              Praise &amp; Worship Night
            </h2>
          </div>

          {/* Middle: Icon + text metadata separated by hairlines */}
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-y-3 gap-x-gutter-lg lg:divide-x lg:divide-primary/25">
            <div className="flex items-center gap-gutter-sm font-body text-body-xs text-on-surface">
              <UsersIcon className="text-on-surface-muted shrink-0" />
              <span>Music Team</span>
            </div>

            <div className="lg:pl-gutter-lg flex items-center gap-gutter-sm font-body text-body-xs text-on-surface">
              <ClockIcon className="text-on-surface-muted shrink-0" />
              <span className="tabular-nums">Today · 7:00 – 9:00 PM</span>
            </div>

            <div className="lg:pl-gutter-lg flex items-center gap-gutter-sm font-body text-body-xs text-on-surface">
              <MapPinIcon className="text-on-surface-muted shrink-0" />
              <span>Parish Hall, Pala</span>
            </div>
          </div>

          {/* Right: Countdown + 44px circular button */}
          <div className="flex items-center justify-between lg:justify-end gap-gutter-md shrink-0">
            <span className="font-meta text-meta-sm text-on-surface-muted tabular-nums">
              Starts in 2h 15m
            </span>
            <button
              type="button"
              onClick={() => handleJumpToDay("day-fri")}
              aria-label="Jump to Praise and Worship Night"
              className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-base leading-none hover:bg-on-secondary transition-colors cursor-pointer"
            >
              ↗
            </button>
          </div>
        </div>
      </section>

      {/* 3. WEEK CONTROLS + DAY-JUMP STRIP (sticky on scroll) */}
      <section
        aria-label="Week controls and day navigation"
        className="sticky top-0 z-30 sticky-controls mt-10 md:mt-12 pt-gutter-md pb-gutter-md"
      >
        {/* Row A: Week Switcher & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-gutter-lg pb-gutter-md">
          {/* Left: Week switcher */}
          <div className="flex flex-wrap items-center gap-3 md:gap-gutter-md">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              aria-label="Previous week"
              className="w-9 h-9 rounded-full border border-primary/35 flex items-center justify-center text-on-surface hover:border-primary hover:bg-warm-sand/50 transition-colors cursor-pointer"
            >
              ‹
            </button>
            <span className="font-headline text-title-md text-on-surface tabular-nums">
              {weekRangeLabel}
            </span>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="Next week"
              className="w-9 h-9 rounded-full border border-primary/35 flex items-center justify-center text-on-surface hover:border-primary hover:bg-warm-sand/50 transition-colors cursor-pointer"
            >
              ›
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              className={`ml-1 md:ml-gutter-sm font-label text-label-sm uppercase pb-0.5 cursor-pointer transition-colors ${
                weekOffset === 0
                  ? "text-on-surface border-b border-primary"
                  : "text-on-surface-muted hover:text-on-surface border-b border-transparent hover:border-primary/40"
              }`}
            >
              THIS WEEK
            </button>
          </div>

          {/* Right: Team dropdown + All / Weekly / Special text toggle */}
          <div className="flex flex-wrap items-center justify-between md:justify-end gap-6 md:gap-gutter-xl">
            <div className="relative flex items-center">
              <label htmlFor="team-filter" className="sr-only">
                Filter by team
              </label>
              <select
                id="team-filter"
                value={teamFilter}
                onChange={(e) => setTeamFilter(e.target.value)}
                className="bg-transparent border-0 border-b border-primary/35 pr-6 py-1 font-body text-body-xs text-on-surface appearance-none focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="all">All teams</option>
                {teamFilters.map((team) => (
                  <option key={team} value={team}>
                    {team}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-on-surface-muted"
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

            <div
              role="group"
              aria-label="Filter by recurrence"
              className="flex items-center gap-gutter-md font-label text-label-sm uppercase"
            >
              {(["all", "weekly", "special"] as const).map((filter, idx) => {
                const label =
                  filter === "all"
                    ? "All"
                    : filter === "weekly"
                      ? "Weekly"
                      : "Special";
                const active = typeFilter === filter;
                return (
                  <span key={filter} className="inline-flex items-center gap-gutter-md">
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-on-surface-muted">
                        ·
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setTypeFilter(filter)}
                      aria-pressed={active}
                      className={`pb-0.5 cursor-pointer transition-colors ${
                        active
                          ? "text-on-surface border-b-2 border-primary"
                          : "text-on-surface-muted hover:text-on-surface"
                      }`}
                    >
                      {label}
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Row B: Day-Jump Strip (7 equal cells divided by vertical hairlines) */}
        <div className="grid grid-cols-7 border-t border-b border-primary/30 divide-x divide-primary/25">
          {computedDays.map((day) => {
            const dots = day.baseGatherings;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => handleJumpToDay(day.id)}
                className={`py-3 sm:py-gutter-md px-1 sm:px-gutter-md flex flex-col items-center gap-gutter-xs transition-colors cursor-pointer group ${
                  day.isToday
                    ? "bg-warm-sand/75 border-t-2 border-primary"
                    : "hover:bg-pale-lavender/45"
                }`}
              >
                <span
                  className={`font-label text-[10px] sm:text-label-sm uppercase ${
                    day.isToday
                      ? "text-on-surface font-semibold"
                      : "text-on-surface-muted group-hover:text-on-surface"
                  }`}
                >
                  {day.isToday ? "TODAY" : day.shortName}
                </span>
                <span
                  className={`font-headline text-[22px] sm:text-headline-md tabular-nums transition-transform group-hover:-translate-y-0.5 ${
                    day.isToday || day.dayOffset >= 4
                      ? "text-on-surface"
                      : "text-on-surface-muted group-hover:text-on-surface"
                  }`}
                >
                  {day.dateNumber}
                </span>
                <div
                  className="flex items-center justify-center gap-1 sm:gap-1.5 h-3"
                  aria-label={
                    dots.length === 0
                      ? "No gatherings"
                      : `${dots.length} gatherings`
                  }
                >
                  {dots.length === 0 ? (
                    <span className="font-meta text-meta-sm text-on-surface-muted">
                      —
                    </span>
                  ) : (
                    dots.map((g) => {
                      if (g.cancelledNote) {
                        return (
                          <span
                            key={g.id}
                            className="w-1.5 h-1.5 rounded-full border border-primary"
                          />
                        );
                      }
                      if (g.type === "special") {
                        return (
                          <span
                            key={g.id}
                            className="w-2 h-2 rounded-full bg-primary ring-2 ring-warm-sand"
                          />
                        );
                      }
                      return (
                        <span
                          key={g.id}
                          className="w-1.5 h-1.5 rounded-full bg-primary"
                        />
                      );
                    })
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Row C: Quiet Key */}
        <div className="mt-gutter-md flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-xs font-meta text-meta-sm text-on-surface-muted">
          <span className="inline-flex items-center gap-gutter-xs">
            <RepeatIcon />
            <span>Weekly</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-gutter-xs">
            <StarIcon />
            <span>Special · this week only</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-gutter-xs">
            <CalendarXIcon />
            <span>Not happening this week</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-gutter-xs">
            <span
              className="w-2 h-2 rounded-full bg-terracotta-live"
              aria-hidden="true"
            />
            <span>Happening now</span>
          </span>
        </div>
      </section>

      {/* 4. THE DAY-BY-DAY SCHEDULE */}
      <section aria-label="Weekly gatherings by day" className="mt-8">
        {/* Column Header (desktop only) */}
        <div className="hidden lg:grid grid-cols-12 gap-gutter-lg pb-gutter-md font-label text-label-xs uppercase text-on-surface-muted">
          <div className="col-span-3">DAY</div>
          <div className="col-span-2">TIME</div>
          <div className="col-span-3">GATHERING</div>
          <div className="col-span-2">VENUE</div>
          <div className="col-span-2">CONTACT</div>
        </div>

        {computedDays.map((day) => {
          const isEmptyTemplate = day.baseGatherings.length === 0;
          const isFilteredEmpty =
            !isEmptyTemplate && day.visibleGatherings.length === 0;

          if (isEmptyTemplate) {
            return (
              <div
                key={day.id}
                id={day.id}
                className="scroll-mt-52 border-t border-primary/30 py-6 grid grid-cols-1 lg:grid-cols-12 gap-2 lg:gap-gutter-lg items-center"
              >
                <div className="lg:col-span-3 flex items-baseline gap-gutter-md">
                  <h3 className="font-headline text-title-md text-on-surface">
                    {day.dayName}
                  </h3>
                  <span className="font-meta text-meta-sm text-on-surface-muted">
                    {day.dateLabel}
                  </span>
                </div>
                <div className="lg:col-span-9">
                  <p className="font-body text-body-xs italic text-on-surface-muted">
                    No gatherings this day
                  </p>
                </div>
              </div>
            );
          }

          return (
            <div
              key={day.id}
              id={day.id}
              className={`scroll-mt-52 ${
                day.isToday
                  ? "border-t-2 border-primary"
                  : "border-t border-primary/30"
              } py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-lg items-start transition-opacity ${
                isFilteredEmpty ? "opacity-45" : ""
              }`}
            >
              {/* Left Day Column */}
              <div className="lg:col-span-3 lg:sticky lg:top-52">
                {day.isToday && (
                  <div className="flex items-center gap-gutter-sm mb-gutter-xs">
                    <span
                      className="w-6 h-[1px] bg-primary"
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-sm uppercase text-on-surface">
                      TODAY
                    </span>
                  </div>
                )}
                <h3 className="font-headline text-headline-lg text-on-surface">
                  {day.dayName}
                </h3>
                <p className="mt-gutter-xs font-body text-body-xs text-on-surface-muted">
                  {day.dateLabel}
                </p>
                <p className="mt-gutter-sm font-label text-label-sm uppercase text-on-surface-muted">
                  {day.visibleGatherings.length}{" "}
                  {day.visibleGatherings.length === 1
                    ? "gathering"
                    : "gatherings"}
                </p>
              </div>

              {/* Right Gatherings List */}
              <div className="lg:col-span-9 flex flex-col divide-y divide-primary/20">
                {isFilteredEmpty ? (
                  <p className="py-4 font-body text-body-xs italic text-on-surface-muted">
                    No gatherings match the current filter
                  </p>
                ) : (
                  day.visibleGatherings.map((g) => {
                    const icsKey = `${day.icsDay}-${g.id}`;
                    const isAdded = Boolean(addedIds[icsKey]);
                    const isSpecial = g.type === "special";
                    const isCancelled = Boolean(g.cancelledNote);

                    return (
                      <article
                        key={g.id}
                        className={`grid grid-cols-1 md:grid-cols-9 gap-4 lg:gap-gutter-lg items-start transition-colors ${
                          isSpecial
                            ? "bg-warm-sand/65 rounded-2xl border-l-2 border-primary px-5 sm:px-gutter-lg py-6 my-2"
                            : isCancelled
                              ? "py-6"
                              : "py-6 px-3 -mx-3 rounded-2xl hover:bg-pale-lavender/45 group"
                        }`}
                      >
                        {/* TIME */}
                        <div
                          className={`md:col-span-2 ${
                            isCancelled ? "text-on-surface-muted" : ""
                          }`}
                        >
                          {g.isNext && (
                            <div className="inline-flex items-center gap-1.5 mb-1">
                              <span
                                className="w-2 h-2 rounded-full border border-primary"
                                aria-hidden="true"
                              />
                              <span className="font-label text-label-xs uppercase text-on-surface">
                                NEXT
                              </span>
                            </div>
                          )}
                          <p
                            className={`font-headline text-title-md tabular-nums ${
                              isCancelled
                                ? "text-on-surface-muted"
                                : "text-on-surface"
                            }`}
                          >
                            {g.startTimeLabel}
                          </p>
                          <p className="mt-1 font-meta text-meta-sm text-on-surface-muted tabular-nums">
                            {g.endTimeLabel}
                          </p>
                        </div>

                        {/* GATHERING */}
                        <div className="md:col-span-3">
                          {isSpecial && (
                            <p className="inline-flex items-center gap-gutter-xs font-label text-label-xs uppercase text-on-surface mb-1">
                              <StarIcon />
                              <span>SPECIAL · THIS WEEK ONLY</span>
                            </p>
                          )}
                          <h4
                            className={`font-headline text-title-md text-balance transition-transform ${
                              isCancelled
                                ? "text-on-surface-muted line-through decoration-primary"
                                : "text-on-surface group-hover:translate-x-1"
                            }`}
                          >
                            {g.title}
                          </h4>
                          <p className="mt-1.5 inline-flex items-center gap-gutter-xs font-body text-body-xs text-on-surface-muted">
                            <UsersIcon />
                            <span>{g.team}</span>
                          </p>

                          {g.recurrenceLabel && !isCancelled && (
                            <p className="mt-1 flex items-center gap-gutter-xs font-meta text-meta-sm text-on-surface-muted">
                              <RepeatIcon />
                              <span>{g.recurrenceLabel}</span>
                            </p>
                          )}

                          {g.specialNote && (
                            <p className="mt-1.5 font-body text-body-xs italic text-on-surface-muted">
                              {g.specialNote}
                            </p>
                          )}

                          {g.cancelledNote && (
                            <p className="mt-1.5 flex items-center gap-gutter-xs font-meta text-meta-sm text-on-surface">
                              <CalendarXIcon className="shrink-0" />
                              <span>{g.cancelledNote}</span>
                            </p>
                          )}
                        </div>

                        {/* VENUE */}
                        <div
                          className={`md:col-span-2 ${
                            isCancelled ? "text-on-surface-muted" : ""
                          }`}
                        >
                          <p
                            className={`inline-flex items-center gap-gutter-xs font-meta text-meta-md ${
                              isCancelled
                                ? "text-on-surface-muted"
                                : "font-medium text-on-surface"
                            }`}
                          >
                            <MapPinIcon
                              className={
                                isCancelled
                                  ? "shrink-0"
                                  : "text-on-surface-muted shrink-0"
                              }
                            />
                            <span>{g.venue}</span>
                          </p>
                          {!isCancelled && (
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${g.directionsQuery}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 block font-meta text-meta-sm text-on-surface-muted hover:text-on-surface"
                            >
                              Directions ↗
                            </a>
                          )}
                        </div>

                        {/* CONTACT */}
                        <div className="md:col-span-2 flex items-start justify-between gap-gutter-sm">
                          <div className="flex flex-col gap-gutter-xs">
                            <p
                              className={`font-meta text-meta-md ${
                                isCancelled
                                  ? "text-on-surface-muted"
                                  : "text-on-surface"
                              }`}
                            >
                              {g.contactName}
                            </p>
                            {!isCancelled && (
                              <>
                                <a
                                  href={g.contactPhoneHref}
                                  className="font-meta text-meta-sm text-on-surface-muted hover:text-on-surface tabular-nums"
                                >
                                  {g.contactPhoneDisplay}
                                </a>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAddSingleIcs(g, day.icsDay)
                                  }
                                  className="mt-1 inline-flex items-center gap-gutter-xs font-meta text-meta-sm text-on-surface-muted hover:text-on-surface cursor-pointer text-left"
                                >
                                  <CalendarPlusIcon />
                                  <span>
                                    {isAdded
                                      ? "Added (.ics)"
                                      : "Add to calendar"}
                                  </span>
                                </button>
                              </>
                            )}
                          </div>
                          {!isSpecial && !isCancelled && (
                            <span
                              className="hidden md:inline text-on-surface font-body text-body-sm opacity-0 group-hover:opacity-100 transition-opacity"
                              aria-hidden="true"
                            >
                              ↗
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* 5. CLOSING ROW */}
      <section className="mt-16 md:mt-24 border-t border-primary/30 pt-10 pb-16 flex flex-col sm:flex-row sm:items-center justify-between gap-6 lg:gap-gutter-lg">
        <div>
          <h3 className="font-headline text-headline-md text-on-surface">
            Can’t find what you’re looking for?
          </h3>
          <Link
            href="/#contact"
            className="mt-gutter-sm inline-flex items-center gap-gutter-xs font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors"
          >
            <span>Contact us ↗</span>
          </Link>
        </div>

        <div className="sm:text-right">
          <button
            type="button"
            onClick={() => {
              setWeekOffset((w) => w + 1);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors cursor-pointer"
          >
            NEXT WEEK ›
          </button>
          <p className="mt-gutter-sm font-meta text-meta-sm text-on-surface-muted tabular-nums">
            {nextWeekShortLabel}
          </p>
        </div>
      </section>
    </main>
  );
}
