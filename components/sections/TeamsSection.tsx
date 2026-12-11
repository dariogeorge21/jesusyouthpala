"use client";

import { useState } from "react";
import { TEAMS_DATA } from "@/lib/landing-data";

export function TeamsSection() {
  // Start with 03 Parish Team active as in the Stitch design screen
  const [activeIndex, setActiveIndex] = useState(2);
  const activeTeam = TEAMS_DATA[activeIndex];

  const prevTeams = TEAMS_DATA.slice(Math.max(0, activeIndex - 2), activeIndex);
  const nextTeams = TEAMS_DATA.slice(activeIndex + 1, activeIndex + 3);
  const progressPct = ((activeIndex + 1) / TEAMS_DATA.length) * 100;

  return (
    <section
      id="ministries"
      className="relative w-full overflow-hidden bg-warm-off-white flex items-center py-16 lg:py-24"
    >
      {/* LAYER 0: Large sculptural 3D matte ribbon sweeping diagonally behind the right half */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 1000"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full object-cover"
        >
          <defs>
            <radialGradient id="upperLeftLight" cx="15%" cy="10%" r="85%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
              <stop offset="55%" stopColor="#F7F3EE" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#F7F3EE" stopOpacity="1" />
            </radialGradient>
            <linearGradient
              id="diagonalRibbon"
              x1="20%"
              y1="0%"
              x2="90%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="35%" stopColor="#E6E0F0" />
              <stop offset="72%" stopColor="#E5E4E2" />
              <stop offset="100%" stopColor="#D9CBBF" />
            </linearGradient>
            <linearGradient
              id="ribbonFoldMocha"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#6F4E37" stopOpacity="0" />
              <stop offset="50%" stopColor="#6F4E37" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#6F4E37" stopOpacity="0.06" />
            </linearGradient>
            <filter
              id="ribbonSoftShadow"
              x="-15%"
              y="-15%"
              width="130%"
              height="130%"
            >
              <feDropShadow
                dx="16"
                dy="28"
                stdDeviation="28"
                floodColor="#6F4E37"
                floodOpacity="0.14"
              />
            </filter>
            <filter
              id="foldBlur"
              x="-15%"
              y="-15%"
              width="130%"
              height="130%"
            >
              <feGaussianBlur stdDeviation="20" />
            </filter>
          </defs>
          <rect width="1440" height="1000" fill="url(#upperLeftLight)" />
          <path
            d="M560 -60 C 780 90, 1080 120, 1260 360 C 1440 600, 1180 860, 860 1040 C 660 880, 620 610, 780 410 C 900 260, 720 70, 560 -60 Z"
            fill="url(#diagonalRibbon)"
            filter="url(#ribbonSoftShadow)"
          />
          <path
            d="M770 380 C 900 450, 990 610, 880 790 C 990 680, 1060 510, 920 350 Z"
            fill="url(#ribbonFoldMocha)"
            filter="url(#foldBlur)"
          />
        </svg>
      </div>

      {/* LAYER 1: 12-column grid */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-16 xl:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-gutter-lg items-center">
        {/* LEFT ZONE (columns 1-4): Sticky Index */}
        <aside className="lg:col-span-4 flex flex-col justify-between lg:min-h-[700px]">
          <div>
            <div className="border-t border-primary/30 pt-gutter-md">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                03 — OUR TEAMS
              </span>
            </div>

            <h2 className="mt-gutter-lg font-display text-[36px] sm:text-display-md text-on-surface">
              Eight teams, <em className="italic">one mission.</em>
            </h2>

            <p className="mt-gutter-md font-body text-body-sm text-on-surface-muted max-w-[300px] text-pretty">
              The people and ministries who carry Jesus Youth Pala forward, from
              campuses and parishes to music, prayer and mission.
            </p>

            {/* Vertical Team Index (8 rows) */}
            <nav
              aria-label="Team Index"
              className="mt-gutter-xl border-t border-b border-primary/20 divide-y divide-primary/20"
            >
              {TEAMS_DATA.map((team, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={team.num}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-current={isActive ? "true" : undefined}
                    className={`team-row relative w-full py-2.5 flex items-center gap-gutter-sm text-left cursor-pointer transition-opacity ${
                      isActive ? "opacity-100" : "opacity-80 hover:opacity-100"
                    }`}
                  >
                    {isActive && (
                      <span
                        className="hidden sm:inline-block w-6 h-[1.5px] bg-primary -ml-8 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`font-label text-label-sm tabular-nums ${
                        isActive
                          ? "text-on-surface font-semibold"
                          : "text-on-surface-muted"
                      }`}
                    >
                      {team.num}
                    </span>
                    <span
                      className={`font-label text-label-md uppercase text-on-surface ${
                        isActive ? "font-semibold" : ""
                      }`}
                    >
                      {team.name}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Progress Indicator */}
          <div className="pt-gutter-lg flex items-center gap-gutter-md">
            <span className="font-label text-label-sm uppercase text-on-surface tabular-nums">
              {activeTeam.num} / 08
            </span>
            <div className="flex-1 h-[1.5px] bg-primary/20 overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) =>
                    prev === 0 ? TEAMS_DATA.length - 1 : prev - 1
                  )
                }
                aria-label="Previous team"
                className="w-8 h-8 rounded-full border border-primary/35 flex items-center justify-center text-xs text-on-surface hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) =>
                    prev === TEAMS_DATA.length - 1 ? 0 : prev + 1
                  )
                }
                aria-label="Next team"
                className="w-8 h-8 rounded-full border border-primary/35 flex items-center justify-center text-xs text-on-surface hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
              >
                →
              </button>
            </div>
          </div>
        </aside>

        {/* RIGHT ZONE (columns 5-12): Tactile Frosted Glass Card Stack */}
        <div className="lg:col-span-8 relative lg:h-[700px] flex items-center justify-end">
          <div className="relative w-full max-w-[760px] min-h-[460px] lg:h-[680px]">
            {/* Compressed Slivers (Scrolled past) */}
            {prevTeams.map((team, idx) => {
              const isFirst = idx === 0 && prevTeams.length === 2;
              return (
                <button
                  key={team.num}
                  type="button"
                  onClick={() =>
                    setActiveIndex(
                      TEAMS_DATA.findIndex((t) => t.num === team.num)
                    )
                  }
                  aria-label={`Select ${team.name}`}
                  className={`hidden lg:flex ${team.tintClass} absolute left-0 right-0 rounded-deck px-12 pt-3 items-start justify-between origin-top cursor-pointer transition-all ${
                    isFirst
                      ? "top-0 h-[120px] scale-[0.96] z-10 opacity-95"
                      : "top-10 h-[140px] scale-[0.98] z-20"
                  }`}
                >
                  <div className="flex items-center gap-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {team.num}
                    </span>
                    <span className="font-label text-label-sm uppercase text-on-surface">
                      {team.name}
                    </span>
                  </div>
                  <span className="font-label text-label-xs uppercase text-on-surface-muted">
                    {team.category}
                  </span>
                </button>
              );
            })}

            {/* Peeking Cards (Coming next) */}
            {nextTeams
              .slice()
              .reverse()
              .map((team, revIdx) => {
                const isFarther = nextTeams.length === 2 && revIdx === 0;
                return (
                  <button
                    key={team.num}
                    type="button"
                    onClick={() =>
                      setActiveIndex(
                        TEAMS_DATA.findIndex((t) => t.num === team.num)
                      )
                    }
                    aria-label={`Select ${team.name}`}
                    className={`hidden lg:flex ${team.tintClass} absolute left-0 right-0 h-[540px] rounded-deck px-12 pb-2 items-end justify-between origin-bottom cursor-pointer transition-all ${
                      isFarther
                        ? "top-[128px] scale-[0.92] z-10 opacity-75"
                        : "top-[104px] scale-[0.96] z-20 opacity-90"
                    }`}
                  >
                    <div className="flex items-center gap-gutter-md">
                      <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                        {team.num}
                      </span>
                      <span className="font-label text-label-sm uppercase text-on-surface">
                        {team.name}
                      </span>
                    </div>
                    <span className="font-label text-label-xs uppercase text-on-surface-muted">
                      {team.category}
                    </span>
                  </button>
                );
              })}

            {/* ACTIVE CARD */}
            <article
              aria-label={`${activeTeam.num} ${activeTeam.name}`}
              className="glass-card-active relative lg:absolute lg:top-[80px] left-0 right-0 min-h-[440px] lg:h-[540px] rounded-deck p-7 sm:p-10 lg:p-12 flex flex-col justify-between overflow-hidden z-30 transition-all"
            >
              <svg
                className="pointer-events-none absolute top-0 right-0 w-[260px] lg:w-[340px] h-[260px] lg:h-[340px] opacity-35"
                viewBox="0 0 340 340"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="280"
                  cy="60"
                  r="180"
                  stroke="#FFFFFF"
                  strokeWidth="1"
                />
                <circle
                  cx="280"
                  cy="60"
                  r="125"
                  stroke="#FFFFFF"
                  strokeWidth="1"
                />
                <circle
                  cx="280"
                  cy="60"
                  r="72"
                  stroke="#FFFFFF"
                  strokeWidth="1"
                />
              </svg>

              {/* Top Row */}
              <div className="relative z-10 flex items-start justify-between">
                <span className="font-card text-[72px] sm:text-[96px] lg:text-card-num-lg sculpted-num tabular-nums select-none">
                  {activeTeam.num}
                </span>
                <span className="font-label text-label-xs uppercase text-on-surface-muted pt-gutter-xs">
                  {activeTeam.category}
                </span>
              </div>

              {/* Middle-Left: Team Name + Description */}
              <div className="relative z-10 my-6 lg:my-0">
                <h3 className="font-display text-[36px] sm:text-[48px] lg:text-display-sm text-on-surface">
                  {activeTeam.name}
                </h3>
                <p className="mt-gutter-md font-body text-body-md text-on-surface-muted max-w-[440px] text-pretty">
                  {activeTeam.description}
                </p>
              </div>

              {/* Bottom Row: Coordinator + CTA */}
              <div className="relative z-10 border-t border-primary/20 pt-gutter-lg flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-gutter-md">
                  <div className="w-[52px] h-[52px] rounded-full bg-platinum-silver ring-2 ring-white/80 flex items-center justify-center shrink-0">
                    <span className="font-title text-title-md text-on-surface">
                      {activeTeam.coordinatorInitials}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-xs uppercase text-on-surface-muted">
                      TEAM COORDINATOR
                    </span>
                    <span className="font-body text-body-sm font-medium text-on-surface">
                      {activeTeam.coordinatorName}
                    </span>
                  </div>
                </div>

                <a
                  href={activeTeam.href}
                  className="team-cta inline-flex items-center gap-gutter-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span className="font-label text-label-md uppercase text-on-surface">
                    Explore the team
                  </span>
                  <span className="team-cta-btn w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-base leading-none">
                    <span aria-hidden="true">↗</span>
                  </span>
                </a>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
