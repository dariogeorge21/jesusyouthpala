"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MaskHeading } from "@/components/motion/MaskHeading";
import { SectionIndex } from "@/components/motion/SectionIndex";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";
import type { ExtendedTeamItem } from "@/lib/cms/adapters";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

gsap.registerPlugin(ScrollTrigger);

const CIRCLE_RADIUS = 72;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

function DesktopCoordinatorCircle({
  team,
  isActive,
  prefersReducedMotion,
}: {
  team: ExtendedTeamItem;
  isActive: boolean;
  prefersReducedMotion: boolean;
}) {
  return (
    <div className="hidden lg:flex flex-col items-center text-center shrink-0 pr-2 xl:pr-6">
      <div className="relative w-36 h-36 xl:w-40 xl:h-40 flex items-center justify-center">
        {/* Exponential-speed drawn circle stroke */}
        <svg
          viewBox="0 0 160 160"
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="80"
            cy="80"
            r={CIRCLE_RADIUS}
            fill="none"
            stroke="rgba(112, 75, 53, 0.14)"
            strokeWidth="1.5"
          />
          <motion.circle
            cx="80"
            cy="80"
            r={CIRCLE_RADIUS}
            fill="none"
            stroke="#704B35"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray={CIRCLE_CIRCUMFERENCE}
            initial={false}
            animate={{
              strokeDashoffset:
                isActive || prefersReducedMotion ? 0 : CIRCLE_CIRCUMFERENCE,
            }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.65, ease: [0.16, 1, 0.3, 1] }
            }
          />
        </svg>

        {/* Coordinator Photo / Initials fading in as circle completes */}
        <motion.div
          initial={false}
          animate={
            isActive || prefersReducedMotion
              ? { opacity: 1, scale: 1 }
              : { opacity: 0, scale: 0.92 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.42, delay: isActive ? 0.24 : 0, ease: [0.22, 1, 0.36, 1] }
          }
          className="relative w-[124px] h-[124px] xl:w-[138px] xl:h-[138px] rounded-full bg-platinum-silver ring-2 ring-white/90 shadow-[0_10px_28px_-12px_rgba(69,42,22,0.28)] flex items-center justify-center overflow-hidden"
        >
          {team.coordinatorImageUrl ? (
            <Image
              src={team.coordinatorImageUrl}
              alt={team.coordinatorName}
              fill
              sizes="140px"
              className="object-cover"
            />
          ) : (
            <span className="font-display text-3xl text-on-surface">
              {team.coordinatorInitials}
            </span>
          )}
        </motion.div>
      </div>

      {/* Coordinator Role + Name revealed after photo */}
      <motion.div
        initial={false}
        animate={
          isActive || prefersReducedMotion
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: 8 }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.36, delay: isActive ? 0.38 : 0, ease: [0.22, 1, 0.36, 1] }
        }
        className="mt-3 flex flex-col items-center max-w-[190px]"
      >
        <span className="font-label text-[10px] tracking-[0.14em] uppercase text-on-surface-muted leading-tight">
          TEAM COORDINATOR
        </span>
        <span className="mt-0.5 font-body text-sm font-medium text-on-surface leading-snug truncate max-w-full">
          {team.coordinatorName}
        </span>
      </motion.div>
    </div>
  );
}

function MagneticExploreTeamLink({
  href,
  isActive,
  disabledMotion,
  onAnchorClick,
}: {
  href: string;
  isActive: boolean;
  disabledMotion: boolean;
  onAnchorClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  return (
    <motion.a
      href={href}
      tabIndex={isActive ? 0 : -1}
      onClick={onAnchorClick}
      onMouseMove={(e) => {
        if (disabledMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
        const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
        setOffset({ x: dx, y: dy });
      }}
      onMouseLeave={() => {
        if (offset.x !== 0 || offset.y !== 0) setOffset({ x: 0, y: 0 });
      }}
      animate={disabledMotion ? undefined : { x: offset.x, y: offset.y }}
      whileTap={disabledMotion ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 320, damping: 22, mass: 0.6 }}
      className="team-cta min-h-[44px] shrink-0 inline-flex items-center justify-between @[520px]:justify-start gap-gutter-sm @[520px]:gap-gutter-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="font-label text-label-xs @[520px]:text-label-md uppercase text-on-surface whitespace-nowrap">
        Explore the team
      </span>
      <motion.span
        animate={
          disabledMotion
            ? undefined
            : { x: offset.x * 0.35, y: offset.y * 0.35 }
        }
        transition={{ type: "spring", stiffness: 360, damping: 20, mass: 0.5 }}
        className="team-cta-btn w-9 h-9 @[520px]:w-11 @[520px]:h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-sm @[520px]:text-base leading-none shrink-0"
      >
        <span aria-hidden="true">↗</span>
      </motion.span>
    </motion.a>
  );
}

export function TeamsSection({
  teams = [],
}: {
  teams?: ExtendedTeamItem[];
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ribbonRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const desktopProgressRef = useRef<HTMLDivElement>(null);
  const mobileProgressRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    if (!prefersReducedMotion) return;
    cardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const offset = idx - activeIndex;
      card.style.transform =
        offset === 0
          ? "translate3d(0, 0, 0) scale(1)"
          : offset < 0
            ? `translate3d(0, ${Math.max(-2, offset) * 20}px, 0) scale(0.96)`
            : `translate3d(0, ${Math.min(2, offset) * 20}px, 0) scale(0.96)`;
      card.style.opacity = offset === 0 ? "1" : "0.75";
      card.style.zIndex = String(30 - Math.abs(offset));
      card.style.pointerEvents = offset === 0 ? "auto" : "none";
    });
    const ratio = ((activeIndex + 1) / teams.length).toFixed(4);
    if (desktopProgressRef.current) {
      desktopProgressRef.current.style.transform = `scaleX(${ratio})`;
    }
    if (mobileProgressRef.current) {
      mobileProgressRef.current.style.transform = `scaleX(${ratio})`;
    }
  }, [prefersReducedMotion, activeIndex, teams.length]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || prefersReducedMotion) return;

    const total = teams.length;
    const ctx = gsap.context(() => {
      const updateCards = (progress: number) => {
        const clamped = Math.min(1, Math.max(0, progress));
        const continuousIdx = clamped * (total - 1);
        const nearestIdx = Math.min(total - 1, Math.round(continuousIdx));
        setActiveIndex((prev) => (prev === nearestIdx ? prev : nearestIdx));

        // Continuous scroll-scrubbed progress bar (starts at 1/total for 01, reaches 1 at final card)
        const baseStep = 1 / total;
        const barScaleX = (baseStep + clamped * (1 - baseStep)).toFixed(4);
        if (desktopProgressRef.current) {
          desktopProgressRef.current.style.transform = `scaleX(${barScaleX})`;
        }
        if (mobileProgressRef.current) {
          mobileProgressRef.current.style.transform = `scaleX(${barScaleX})`;
        }

        if (ribbonRef.current) {
          const rotDeg = (clamped - 0.5) * 10; // max +/-5deg (10deg sweep)
          const transY = (clamped - 0.5) * -40;
          ribbonRef.current.style.transform = `translate3d(0, ${transY.toFixed(1)}px, 0) rotate(${rotDeg.toFixed(2)}deg)`;
        }

        cardRefs.current.forEach((card, idx) => {
          if (!card) return;
          const delta = idx - continuousIdx; // 0 = active, <0 = past, >0 = upcoming

          let translateY = 0;
          let scale = 1;
          let opacity = 1;
          let zIndex = 30;

          if (delta < 0) {
            // Past card compresses upward to a sliver (scale 0.96, translateY -40px)
            const pastT = Math.min(1, Math.abs(delta));
            translateY = -36 * Math.min(1.6, Math.abs(delta));
            scale = 1 - 0.04 * pastT;
            opacity = Math.max(0.45, 1 - 0.35 * pastT);
            zIndex = Math.round(30 - Math.abs(delta) * 2);
            card.style.transformOrigin = "top center";
          } else if (delta > 0) {
            // Upcoming card rises from below and scales to 100%
            const nextT = Math.min(1, delta);
            translateY = nextT * 42 + Math.max(0, delta - 1) * 20;
            scale = 1 - nextT * 0.05;
            opacity = delta <= 2.4 ? 1 - Math.max(0, delta - 1) * 0.22 : 0;
            zIndex = Math.round(30 - delta * 2);
            card.style.transformOrigin = "bottom center";
          } else {
            card.style.transformOrigin = "center center";
          }

          card.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
          card.style.opacity = opacity.toFixed(3);
          card.style.zIndex = String(zIndex);
          card.style.pointerEvents = Math.abs(delta) < 0.65 ? "auto" : "none";
        });
      };

      updateCards(0);

      triggerRef.current = ScrollTrigger.create({
        trigger: stage,
        start: "top top",
        end: () =>
          `+=${window.innerHeight * (window.innerWidth < 768 ? 3.5 : 5)}`,
        pin: true,
        scrub: 0.5,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          updateCards(self.progress);
        },
      });
    }, stage);

    return () => {
      triggerRef.current = null;
      ctx.revert();
    };
  }, [prefersReducedMotion, teams.length]);

  const scrollToTeam = (idx: number) => {
    if (prefersReducedMotion || !triggerRef.current) {
      setActiveIndex(idx);
      return;
    }

    const st = triggerRef.current;
    const ratio = idx / Math.max(1, teams.length - 1);
    const targetY = st.start + ratio * (st.end - st.start);
    scrollTo(targetY);
  };

  const activeTeam = teams[activeIndex] ?? teams[0];
  const initialScaleX = 1 / Math.max(1, teams.length);

  return (
    <section
      id="ministries"
      ref={sectionRef}
      className="relative w-full bg-warm-off-white"
    >
      {/* Pinned viewport stage (desktop & mobile) */}
      <div
        ref={stageRef}
        className="flex relative min-h-[100svh] w-full overflow-hidden items-center py-4 sm:py-8 lg:py-12"
      >
        {/* LAYER 0: Large sculptural 3D matte ribbon with subtle scroll translate & rotate */}
        <div
          ref={ribbonRef}
          className="pointer-events-none absolute inset-0 z-0 will-change-transform"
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
        <div className="relative z-10 w-full px-5 md:px-12 lg:px-16 xl:px-20 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-gutter-lg items-center">
          {/* LEFT ZONE (columns 1-4): Pinned Index & Progress */}
          <aside className="lg:col-span-4 flex flex-col justify-between lg:min-h-[640px]">
            <div>
              <div className="border-t border-primary/30 pt-gutter-sm lg:pt-gutter-md flex items-center justify-between">
                <SectionIndex
                  target={3}
                  label="OUR TEAMS"
                  className="font-label text-label-sm uppercase text-on-surface-muted"
                />
                <span className="lg:hidden font-label text-label-xs uppercase text-on-surface tabular-nums">
                  {activeTeam.num} / {String(teams.length).padStart(2, "0")}
                </span>
              </div>

              <MaskHeading className="mt-2.5 lg:mt-gutter-lg font-display text-[28px] sm:text-[34px] lg:text-display-md leading-[1.08] text-on-surface">
                Eight teams, <em className="italic">one mission.</em>
              </MaskHeading>

              <p className="hidden sm:block mt-gutter-sm lg:mt-gutter-md font-body text-body-xs lg:text-body-sm text-on-surface-muted max-w-[340px] text-pretty">
                The people and ministries who carry Jesus Youth Pala forward,
                from campuses and parishes to music, prayer and mission.
              </p>

              {/* Desktop Vertical Team Index (8 rows) */}
              <nav
                aria-label="Team Index"
                className="hidden lg:block mt-gutter-xl border-t border-b border-primary/20 divide-y divide-primary/20"
              >
                {teams.map((team, idx) => {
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

              {/* Mobile Compact Horizontal Progress Bar + Step Controls */}
              <div className="lg:hidden mt-3 flex items-center gap-3">
                <div className="flex-1 h-[2px] bg-primary/20 overflow-hidden rounded-full">
                  <div
                    ref={mobileProgressRef}
                    className="h-full bg-primary origin-left will-change-transform"
                    style={{ transform: `scaleX(${initialScaleX})` }}
                  />
                </div>
                <span className="font-label text-[11px] uppercase text-on-surface-muted whitespace-nowrap">
                  Scroll to explore
                </span>
              </div>
            </div>

            {/* Desktop Bottom Progress Indicator */}
            <div className="hidden lg:flex pt-gutter-lg items-center gap-gutter-md">
              <span className="font-label text-label-sm uppercase text-on-surface tabular-nums">
                {activeTeam.num} / {String(teams.length).padStart(2, "0")}
              </span>
              <div className="flex-1 h-[1.5px] bg-primary/20 overflow-hidden">
                <div
                  ref={desktopProgressRef}
                  className="h-full bg-primary origin-left will-change-transform"
                  style={{ transform: `scaleX(${initialScaleX})` }}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    scrollToTeam(
                      activeIndex === 0 ? teams.length - 1 : activeIndex - 1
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
                      activeIndex === teams.length - 1 ? 0 : activeIndex + 1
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

          {/* RIGHT ZONE (columns 5-12): Scrubbed Card Stack (desktop & mobile) */}
          <div className="lg:col-span-8 relative h-[500px] sm:h-[520px] lg:h-[660px] flex items-center justify-end">
            <div className="@container relative w-full h-full">
              {teams.map((team, idx) => {
                const isActive = idx === activeIndex;

                return (
                  <article
                    key={team.num}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    aria-hidden={!isActive}
                    aria-label={`${team.num} ${team.name}`}
                    onFocus={() => {
                      if (!isActive) scrollToTeam(idx);
                    }}
                    className={`absolute left-0 right-0 top-[20px] sm:top-[36px] lg:top-[64px] h-[440px] sm:h-[460px] lg:h-[530px] rounded-deck p-6 @[480px]:p-8 @[600px]:p-12 flex flex-col justify-between gap-4 overflow-hidden will-change-transform ${
                      isActive ? "glass-card-active" : team.tintClass
                    }`}
                  >
                    {/* Faint circular linework */}
                    <svg
                      className="pointer-events-none absolute top-0 right-0 w-[160px] @[480px]:w-[260px] @[600px]:w-[340px] h-[160px] @[480px]:h-[260px] @[600px]:h-[340px] opacity-35"
                      viewBox="0 0 340 340"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle cx="280" cy="60" r="180" stroke="#FFFFFF" strokeWidth="1" />
                      <circle cx="280" cy="60" r="125" stroke="#FFFFFF" strokeWidth="1" />
                      <circle cx="280" cy="60" r="72" stroke="#FFFFFF" strokeWidth="1" />
                    </svg>

                    {/* Top Row */}
                    <div className="relative z-10 flex items-start justify-between shrink-0">
                      <span className="font-card text-[48px] @[480px]:text-[72px] @[600px]:text-card-num-lg leading-none sculpted-num tabular-nums select-none">
                        {team.num}
                      </span>
                      <span className="font-label text-label-xs uppercase text-on-surface-muted pt-1">
                        {team.category}
                      </span>
                    </div>

                    {/* Middle: Team Name + Description (left) + Desktop Circled Coordinator (right) */}
                    <div className="relative z-10 my-auto py-1 flex flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-8">
                      <div className="min-w-0">
                        <h3 className="font-display text-[26px] @[480px]:text-[36px] @[600px]:text-display-sm leading-tight text-on-surface">
                          {team.name}
                        </h3>
                        <p className="mt-2 @[480px]:mt-gutter-md font-body text-[14px] @[480px]:text-body-md leading-snug @[480px]:leading-relaxed text-on-surface-muted max-w-[440px] text-pretty">
                          {team.description}
                        </p>
                      </div>

                      <DesktopCoordinatorCircle
                        team={team}
                        isActive={isActive}
                        prefersReducedMotion={prefersReducedMotion}
                      />
                    </div>

                    {/* Bottom Row: Mobile Coordinator + CTA */}
                    <div className="relative z-10 shrink-0 border-t border-primary/20 pt-3.5 @[520px]:pt-gutter-lg flex flex-col @[520px]:flex-row @[520px]:items-center @[520px]:justify-between lg:justify-end gap-2.5 @[520px]:gap-4">
                      <div className="flex lg:hidden items-center gap-gutter-sm @[520px]:gap-gutter-md min-w-0">
                        <div className="relative w-10 h-10 @[520px]:w-[52px] @[520px]:h-[52px] rounded-full bg-platinum-silver ring-2 ring-white/80 flex items-center justify-center shrink-0 overflow-hidden">
                          {team.coordinatorImageUrl ? (
                            <Image
                              src={team.coordinatorImageUrl}
                              alt={team.coordinatorName}
                              fill
                              sizes="52px"
                              className="object-cover"
                            />
                          ) : (
                            <span className="font-title text-body-xs @[520px]:text-title-md text-on-surface">
                              {team.coordinatorInitials}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-label text-[10px] @[520px]:text-label-xs uppercase text-on-surface-muted leading-tight">
                            TEAM COORDINATOR
                          </span>
                          <span className="font-body text-body-sm font-medium text-on-surface leading-snug">
                            {team.coordinatorName}
                          </span>
                        </div>
                      </div>

                      <MagneticExploreTeamLink
                        href={team.href}
                        isActive={isActive}
                        disabledMotion={prefersReducedMotion || isTouchDevice}
                        onAnchorClick={(e) => {
                          if (team.href.startsWith("#")) {
                            e.preventDefault();
                            scrollTo(team.href);
                          }
                        }}
                      />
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
