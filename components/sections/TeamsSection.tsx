"use client";

import { useEffect, useRef, useState } from "react";
import { TEAMS_DATA } from "@/lib/landing-data";

export function TeamsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const ribbonRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const updateOnScroll = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable));

      if (ribbonRef.current) {
        ribbonRef.current.style.transform = `translate3d(0, ${((raw - 0.5) * -36).toFixed(1)}px, 0)`;
      }

      const nextIdx = Math.min(
        TEAMS_DATA.length - 1,
        Math.floor(raw * TEAMS_DATA.length)
      );
      setActiveIndex(nextIdx);
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateOnScroll);
      }
    };

    updateOnScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollToTeam = (idx: number) => {
    const el = sectionRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const sectionTop = window.scrollY + el.getBoundingClientRect().top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetScrollY =
      sectionTop + ((idx + 0.25) / TEAMS_DATA.length) * scrollable;

    window.scrollTo({
      top: targetScrollY,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  const activeTeam = TEAMS_DATA[activeIndex];
  const progressPct = ((activeIndex + 1) / TEAMS_DATA.length) * 100;

  return (
    <section
      id="ministries"
      ref={sectionRef}
      className="relative w-full bg-warm-off-white"
      style={{ height: `${TEAMS_DATA.length * 52}svh` }}
    >
      {/* Sticky viewport stage: works on both desktop and mobile scrolling */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex items-center py-6 sm:py-10 lg:py-12">
        {/* LAYER 0: Large sculptural 3D matte ribbon with subtle scroll parallax */}
        <div
          ref={ribbonRef}
          className="pointer-events-none absolute inset-0 z-0 transition-transform duration-150 ease-out motion-reduce:transition-none"
          style={{
            transform: "translate3d(0, 18px, 0)",
          }}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 1440 1000"
            preserveAspectRatio="xMidYMid slice"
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

        {/* LAYER 1: Full-width 12-column grid */}
        <div className="relative z-10 w-full px-6 sm:px-10 lg:px-16 xl:px-20 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-lg items-center">
          {/* LEFT ZONE (columns 1-4): Index & Progress */}
          <aside className="lg:col-span-4 flex flex-col justify-between lg:min-h-[640px]">
            <div>
              <div className="border-t border-primary/30 pt-gutter-sm lg:pt-gutter-md flex items-center justify-between">
                <span className="font-label text-label-sm uppercase text-on-surface-muted">
                  03 — OUR TEAMS
                </span>
                <span className="lg:hidden font-label text-label-xs uppercase text-on-surface tabular-nums">
                  {activeTeam.num} / 08
                </span>
              </div>

              <h2 className="mt-3 lg:mt-gutter-lg font-display text-[28px] sm:text-[36px] lg:text-display-md text-on-surface">
                Eight teams, <em className="italic">one mission.</em>
              </h2>

              <p className="hidden sm:block mt-gutter-sm lg:mt-gutter-md font-body text-body-xs lg:text-body-sm text-on-surface-muted max-w-[340px] text-pretty">
                The people and ministries who carry Jesus Youth Pala forward,
                from campuses and parishes to music, prayer and mission.
              </p>

              {/* Desktop Vertical Team Index (8 rows) */}
              <nav
                aria-label="Team Index"
                className="hidden lg:block mt-gutter-xl border-t border-b border-primary/20 divide-y divide-primary/20"
              >
                {TEAMS_DATA.map((team, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={team.num}
                      type="button"
                      onClick={() => scrollToTeam(idx)}
                      aria-current={isActive ? "true" : undefined}
                      className={`team-row relative w-full py-2.5 flex items-center gap-gutter-sm text-left cursor-pointer transition-opacity ${
                        isActive ? "opacity-100" : "opacity-65 hover:opacity-100"
                      }`}
                    >
                      {isActive && (
                        <span
                          className="inline-block w-6 h-[1.5px] bg-primary -ml-8 shrink-0"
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

              {/* Mobile Compact Horizontal Progress Bar */}
              <div className="lg:hidden mt-3 flex items-center gap-3">
                <div className="flex-1 h-[2px] bg-primary/20 overflow-hidden rounded-full">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="font-label text-[10px] uppercase text-on-surface-muted whitespace-nowrap">
                  Scroll to explore
                </span>
              </div>
            </div>

            {/* Desktop Bottom Progress Indicator */}
            <div className="hidden lg:flex pt-gutter-lg items-center gap-gutter-md">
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
                    scrollToTeam(
                      activeIndex === 0 ? TEAMS_DATA.length - 1 : activeIndex - 1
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
                    scrollToTeam(
                      activeIndex === TEAMS_DATA.length - 1 ? 0 : activeIndex + 1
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

          {/* RIGHT ZONE (columns 5-12): Scroll-driven Frosted Glass Card Stack */}
          <div className="lg:col-span-8 relative h-[430px] sm:h-[490px] lg:h-[660px] flex items-center justify-end">
            <div className="relative w-full h-full">
              {TEAMS_DATA.map((team, idx) => {
                const offset = idx - activeIndex;
                const isActive = offset === 0;
                const isPrevVisible = offset < 0 && offset >= -2;
                const isNextVisible = offset > 0 && offset <= 2;

                if (!isActive && !isPrevVisible && !isNextVisible) {
                  return null;
                }

                // Active card sits at center; past cards compress into top slivers; upcoming cards peek below
                let translateY = 0;
                let scale = 1;
                let opacity = 1;
                let zIndex = 30;

                if (offset < 0) {
                  translateY = offset * 28;
                  scale = 1 + offset * 0.025;
                  opacity = offset === -1 ? 0.92 : 0.72;
                  zIndex = 30 + offset;
                } else if (offset > 0) {
                  translateY = offset * 26;
                  scale = 1 - offset * 0.04;
                  opacity = offset === 1 ? 0.88 : 0.7;
                  zIndex = 30 - offset;
                }

                return (
                  <article
                    key={team.num}
                    aria-hidden={!isActive}
                    aria-label={`${team.num} ${team.name}`}
                    onClick={!isActive ? () => scrollToTeam(idx) : undefined}
                    className={`absolute left-0 right-0 top-[36px] sm:top-[48px] lg:top-[64px] h-[360px] sm:h-[410px] lg:h-[530px] rounded-deck p-6 sm:p-10 lg:p-12 flex flex-col justify-between overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      isActive
                        ? "glass-card-active"
                        : `${team.tintClass} cursor-pointer`
                    }`}
                    style={{
                      transform: `translate3d(0, ${translateY}px, 0) scale(${scale})`,
                      transformOrigin: offset < 0 ? "top center" : "bottom center",
                      opacity,
                      zIndex,
                    }}
                  >
                    {/* Faint circular linework */}
                    <svg
                      className="pointer-events-none absolute top-0 right-0 w-[200px] sm:w-[260px] lg:w-[340px] h-[200px] sm:h-[260px] lg:h-[340px] opacity-35"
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
                      <span className="font-card text-[56px] sm:text-[84px] lg:text-card-num-lg sculpted-num tabular-nums select-none">
                        {team.num}
                      </span>
                      <span className="font-label text-label-xs uppercase text-on-surface-muted pt-gutter-xs">
                        {team.category}
                      </span>
                    </div>

                    {/* Middle: Team Name + Description */}
                    <div className="relative z-10 my-2 lg:my-0">
                      <h3 className="font-display text-[28px] sm:text-[42px] lg:text-display-sm text-on-surface">
                        {team.name}
                      </h3>
                      <p className="mt-2 sm:mt-gutter-md font-body text-body-xs sm:text-body-md text-on-surface-muted max-w-[440px] text-pretty">
                        {team.description}
                      </p>
                    </div>

                    {/* Bottom Row: Coordinator + CTA */}
                    <div className="relative z-10 border-t border-primary/20 pt-3 sm:pt-gutter-lg flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-gutter-sm sm:gap-gutter-md">
                        <div className="w-10 h-10 sm:w-[52px] sm:h-[52px] rounded-full bg-platinum-silver ring-2 ring-white/80 flex items-center justify-center shrink-0">
                          <span className="font-title text-body-sm sm:text-title-md text-on-surface">
                            {team.coordinatorInitials}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="font-label text-[10px] sm:text-label-xs uppercase text-on-surface-muted">
                            TEAM COORDINATOR
                          </span>
                          <span className="font-body text-body-xs sm:text-body-sm font-medium text-on-surface">
                            {team.coordinatorName}
                          </span>
                        </div>
                      </div>

                      <a
                        href={team.href}
                        tabIndex={isActive ? 0 : -1}
                        className="team-cta inline-flex items-center gap-gutter-sm sm:gap-gutter-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <span className="font-label text-label-xs sm:text-label-md uppercase text-on-surface">
                          Explore the team
                        </span>
                        <span className="team-cta-btn w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-sm sm:text-base leading-none">
                          <span aria-hidden="true">↗</span>
                        </span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
