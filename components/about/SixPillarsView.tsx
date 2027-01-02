"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";
import {
  BEGIN_JOURNEY_CARDS,
  ORBIT_NODE_POSITIONS,
  PILLAR_CHAPTERS,
} from "@/data/pillars/data";

const STATEMENT_WORDS = [
  { text: "Jesus", italic: false },
  { text: "Youth", italic: false },
  { text: "is", italic: false },
  { text: "an", italic: false },
  { text: "international", italic: false },
  { text: "Catholic", italic: false },
  { text: "movement", italic: false },
  { text: "that", italic: false },
  { text: "challenges", italic: false },
  { text: "young", italic: false },
  { text: "people", italic: false },
  { text: "to", italic: false },
  { text: "live", italic: false },
  { text: "a", italic: false },
  { text: "meaningful,", italic: true },
  { text: "creative", italic: true },
  { text: "and", italic: true },
  { text: "fulfilling", italic: true },
  { text: "life.", italic: false },
];

export function SixPillarsView() {
  const [expandedId, setExpandedId] = useState<string>("prayer");
  const [activeChapterId, setActiveChapterId] = useState<string>("prayer");
  const [yearsSinceStarted, setYearsSinceStarted] = useState<number | null>(
    null
  );

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setYearsSinceStarted(new Date().getFullYear() - 1985);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);
  const { scrollTo } = useSmoothScroll();
  const statementRef = useRef<HTMLHeadingElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const orbitRef = useRef<HTMLDivElement>(null);
  const orbitRingRef = useRef<HTMLDivElement>(null);
  const orbitNodeRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const mobileOrbitRef = useRef<HTMLDivElement>(null);
  const mobileOrbitRingRef = useRef<HTMLDivElement>(null);
  const mobileOrbitNodeRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const { prefersReducedMotion } = useMotionPrefs();

  // Word-by-word scroll-scrubbed reveal (opacity 0.2 -> 1)
  useEffect(() => {
    if (prefersReducedMotion) {
      wordRefs.current.forEach((w) => {
        if (w) w.style.opacity = "1";
      });
      return;
    }

    let rafId = 0;
    const updateWords = () => {
      rafId = 0;
      const el = statementRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Progress 0 when heading top enters 88% of viewport; 1 when top reaches 28%
      const progress = Math.min(
        1,
        Math.max(0, (vh * 0.88 - rect.top) / (vh * 0.6))
      );

      const total = STATEMENT_WORDS.length;
      wordRefs.current.forEach((w, idx) => {
        if (!w) return;
        const start = idx / total;
        const end = (idx + 1.8) / total;
        const local = Math.min(1, Math.max(0, (progress - start) / (end - start)));
        w.style.opacity = (0.2 + local * 0.8).toFixed(3);
      });
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateWords);
    };

    updateWords();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const section = params.get("section");
    if (!section) return;
    const target = document.getElementById(section);
    if (!target) return;
    const timer = window.setTimeout(() => {
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  // 3D scroll-driven rotation for the Six Pillars orbital spheres (desktop & mobile)
  useEffect(() => {
    if (prefersReducedMotion) {
      if (orbitRingRef.current) orbitRingRef.current.style.transform = "";
      if (mobileOrbitRingRef.current) mobileOrbitRingRef.current.style.transform = "";
      orbitNodeRefs.current.forEach((node) => {
        if (node) node.style.transform = "";
      });
      mobileOrbitNodeRefs.current.forEach((node) => {
        if (node) node.style.transform = "";
      });
      return;
    }

    let rafId = 0;
    const applyOrbitTransform = (
      container: HTMLDivElement | null,
      ring: HTMLDivElement | null,
      nodes: (HTMLAnchorElement | null)[],
      perspectivePx: number
    ) => {
      if (!container || !ring) return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0) return;

      const vh = window.innerHeight;
      const progress = Math.min(
        1,
        Math.max(0, (vh - rect.top) / (vh + rect.height))
      );

      // Continuous Z-orbit (-36deg -> +36deg) + subtle 3D perspective tilt
      const angle = (progress - 0.5) * 72;
      const tiltX = (0.5 - progress) * 14;
      const tiltY = (progress - 0.5) * 12;

      ring.style.transform = `perspective(${perspectivePx}px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) rotateZ(${angle.toFixed(2)}deg)`;

      nodes.forEach((node) => {
        if (!node) return;
        node.style.transform = `rotateZ(${(-angle).toFixed(2)}deg)`;
      });
    };

    const updateOrbit = () => {
      rafId = 0;
      applyOrbitTransform(orbitRef.current, orbitRingRef.current, orbitNodeRefs.current, 1100);
      applyOrbitTransform(
        mobileOrbitRef.current,
        mobileOrbitRingRef.current,
        mobileOrbitNodeRefs.current,
        900
      );
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateOrbit);
    };

    updateOrbit();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    const elements = PILLAR_CHAPTERS.map((p) =>
      document.getElementById(p.id)
    ).filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0 || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const chapter = entry.target.getAttribute("data-chapter");
            if (chapter) setActiveChapterId(chapter);
          }
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: 0.01 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (href.startsWith("#")) {
      e.preventDefault();
      scrollTo(href);
    }
  };

  const activeChapterIndex = Math.max(
    0,
    PILLAR_CHAPTERS.findIndex((c) => c.id === activeChapterId)
  );
  const railProgressPct = (
    ((activeChapterIndex + 1) / PILLAR_CHAPTERS.length) *
    100
  ).toFixed(2);

  return (
    <main className="relative w-full max-w-[1440px] mx-auto">
      {/* 1. HERO: THE COLONNADE */}
      <section className="relative w-full min-h-[760px] lg:min-h-[840px] px-5 md:px-12 lg:px-16 xl:px-[120px] pt-28 md:pt-32 pb-10 flex flex-col justify-between overflow-hidden">
        {/* Background 3D Colonnade on the right two-thirds */}
        <div className="pointer-events-none absolute inset-0 z-0">
          <Image
            src="/images/pillar_hero_colonnade.jpg"
            alt="Six sculptural matte-ceramic columns standing in gentle daylight perspective"
            fill
            priority
            sizes="(max-width: 1440px) 100vw, 1440px"
            className="object-cover object-right opacity-95"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-warm-off-white via-warm-off-white/95 to-transparent w-full md:w-3/4" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-warm-off-white to-transparent" />
        </div>

        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="relative z-10 font-label text-label-sm text-on-surface-muted flex items-center gap-gutter-sm"
        >
          <Link href="/" className="hover:text-on-surface transition-colors">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href="/#about"
            className="hover:text-on-surface transition-colors"
          >
            About
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-on-surface">The Six Pillars</span>
        </nav>

        {/* Foreground Type (Columns 1-7) */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-gutter-md my-auto py-12 lg:py-16">
          <div className="lg:col-span-7 flex flex-col items-start">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              JESUS YOUTH · A WAY OF LIFE
            </span>

            <h1 className="mt-gutter-lg font-display text-[clamp(3.25rem,7.2vw,6.5rem)] leading-[0.95] tracking-[-0.025em] text-on-surface text-balance">
              Built on
              <br />
              <em className="italic">six pillars.</em>
            </h1>

            <p className="mt-gutter-xl font-body text-body-lg text-on-surface max-w-[460px] text-pretty">
              Prayer, the Word, the Sacraments, fellowship, mission and love for
              the poor: six foundations on which every Jesus Youth builds a
              meaningful, joyful life with Christ.
            </p>

            <div className="mt-gutter-xl flex flex-wrap items-center gap-6 lg:gap-gutter-xl">
              <a
                href="#at-a-glance"
                onClick={(e) => handleAnchorClick(e, "#at-a-glance")}
                className="h-12 px-gutter-lg rounded-xl bg-primary text-on-primary font-label text-label-sm uppercase inline-flex items-center gap-gutter-sm hover:bg-on-secondary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>EXPLORE THE PILLARS</span>
                <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
        </div>

        {/* Scroll cue at bottom centre */}
        <div className="relative z-10 flex flex-col items-center gap-gutter-sm pt-gutter-md">
          <span className="font-label text-label-xs uppercase text-on-surface-muted">
            SCROLL
          </span>
          <span className="w-px h-10 bg-primary/40" aria-hidden="true" />
        </div>
      </section>

      {/* 2. WHO WE ARE: JESUS YOUTH IN BRIEF */}
      <section className="px-5 md:px-12 lg:px-16 xl:px-[120px] pt-24 lg:pt-[140px]">
        <div className="border-t border-primary/30 pt-gutter-md flex flex-wrap items-center justify-between gap-2">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            01 — JESUS YOUTH
          </span>
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            AN INTERNATIONAL CATHOLIC MOVEMENT
          </span>
        </div>

        <div className="mt-10 lg:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-lg items-start">
          {/* LEFT (Columns 1-6) */}
          <div className="lg:col-span-6 lg:pr-gutter-md">
            <h2
              ref={statementRef}
              className="font-display text-[clamp(1.875rem,3.2vw,2.75rem)] leading-[1.15] tracking-[-0.02em] text-on-surface text-balance"
            >
              {STATEMENT_WORDS.map((word, idx) => (
                <span
                  key={idx}
                  ref={(el) => {
                    wordRefs.current[idx] = el;
                  }}
                  className={word.italic ? "italic" : undefined}
                >
                  {word.text}
                  {idx < STATEMENT_WORDS.length - 1 ? " " : ""}
                </span>
              ))}
            </h2>
          </div>

          {/* RIGHT (Columns 8-12) */}
          <div className="lg:col-span-5 lg:col-start-8 flex flex-col gap-gutter-lg pt-gutter-xs">
            <p className="font-body text-body-md text-on-surface text-pretty">
              It begins with a personal and loving encounter with Jesus Christ,
              and grows through joyful spirituality and fellowship in a community
              of friends.
            </p>
            <p className="font-body text-body-md text-on-surface text-pretty">
              Every member is called to live their faith daily, sharing the Good
              News in today’s world and carrying the mission of the Church to
              its peripheries.
            </p>
          </div>
        </div>

        {/* FACT STRIP below, full width, between hairlines, responsive 1 -> 2 -> 4 columns */}
        <div className="mt-12 lg:mt-14 border-t border-b border-primary/30 py-8 lg:py-gutter-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-6 sm:gap-y-8 lg:gap-y-0 divide-y sm:divide-y-0 lg:divide-x divide-primary/25">
          <div className="pb-6 sm:pb-0 sm:pr-gutter-lg lg:pr-gutter-xl">
            <div className="font-display text-[32px] sm:text-[36px] lg:text-[44px] leading-[1.05] text-on-surface">
              Kerala
            </div>
            <div className="mt-gutter-sm font-label text-label-xs uppercase text-on-surface-muted">
              BORN IN INDIA
            </div>
          </div>
          <div className="pt-6 sm:pt-0 sm:pl-gutter-lg lg:px-gutter-xl">
            <div className="font-display text-[32px] sm:text-[36px] lg:text-[44px] leading-[1.05] text-on-surface">
              Holy See
            </div>
            <div className="mt-gutter-sm font-label text-label-xs uppercase text-on-surface-muted">
              OFFICIALLY APPROVED
            </div>
          </div>
          <div className="pt-6 sm:pt-0 sm:pr-gutter-lg lg:px-gutter-xl">
            <div className="font-display text-[32px] sm:text-[36px] lg:text-[44px] leading-[1.05] text-on-surface tabular-nums">
              40+
            </div>
            <div className="mt-gutter-sm font-label text-label-xs uppercase text-on-surface-muted">
              COUNTRIES WORLDWIDE
            </div>
          </div>
          <div className="pt-6 sm:pt-0 sm:pl-gutter-lg lg:pl-gutter-xl">
            <div className="font-display text-[32px] sm:text-[36px] lg:text-[44px] leading-[1.05] text-on-surface tabular-nums">
              {yearsSinceStarted ?? "—"}
            </div>
            <div className="mt-gutter-sm font-label text-label-xs uppercase text-on-surface-muted">
              YEARS SINCE STARTED
            </div>
          </div>
        </div>
      </section>

      {/* 3. ONE CENTRE, SIX PILLARS (concept diagram) */}
      <section className="px-5 md:px-12 lg:px-16 xl:px-[120px] pt-24 lg:pt-[140px]">
        <div className="border-t border-primary/30 pt-gutter-md flex items-center justify-between">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            02 — THE HEART OF IT
          </span>
        </div>

        <h2 className="mt-gutter-lg font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.1] tracking-[-0.02em] text-on-surface text-balance">
          Everything begins with <em className="italic">an encounter.</em>
        </h2>

        <div className="mt-10 lg:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-lg items-center">
          {/* Left flanking paragraph */}
          <div className="lg:col-span-3">
            <p className="font-body text-body-md text-on-surface text-pretty">
              The pillars are not six rules to follow. They are six ways our
              friendship with Jesus takes shape in daily life.
            </p>
          </div>

          {/* Centre: ~560px hairline diagram on md+, responsive grid on mobile */}
          <div className="lg:col-span-6 flex justify-center">
            {/* Mobile / small screen giant-wheel 3D orbit */}
            <div
              ref={mobileOrbitRef}
              className="md:hidden relative w-[340px] h-[340px] flex items-center justify-center shrink-0 my-2"
              style={{ perspective: "900px" }}
            >
              <div
                ref={mobileOrbitRingRef}
                className="relative w-full h-full flex items-center justify-center will-change-transform"
                style={{ transformStyle: "preserve-3d" }}
              >
                <svg
                  className="pointer-events-none absolute inset-0 w-full h-full"
                  viewBox="0 0 340 340"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="170"
                    cy="170"
                    r="122"
                    stroke="#6F4E37"
                    strokeOpacity="0.22"
                    strokeWidth="1"
                  />
                  <circle
                    cx="170"
                    cy="170"
                    r="86"
                    stroke="#6F4E37"
                    strokeOpacity="0.08"
                    strokeWidth="1"
                    strokeDasharray="3 5"
                  />
                  {PILLAR_CHAPTERS.map((_, idx) => {
                    const rad = ((idx * 60 - 90) * Math.PI) / 180;
                    const x2 = (170 + 122 * Math.cos(rad)).toFixed(1);
                    const y2 = (170 + 122 * Math.sin(rad)).toFixed(1);
                    return (
                      <line
                        key={idx}
                        x1="170"
                        y1="170"
                        x2={x2}
                        y2={y2}
                        stroke="#6F4E37"
                        strokeOpacity="0.25"
                        strokeWidth="1"
                      />
                    );
                  })}
                </svg>

                {PILLAR_CHAPTERS.map((pillar, idx) => {
                  const rad = ((idx * 60 - 90) * Math.PI) / 180;
                  const left = 170 + 122 * Math.cos(rad) - 38;
                  const top = 170 + 122 * Math.sin(rad) - 38;
                  return (
                    <a
                      key={pillar.id}
                      ref={(el) => {
                        mobileOrbitNodeRefs.current[idx] = el;
                      }}
                      href={`#${pillar.id}`}
                      onClick={(e) => handleAnchorClick(e, `#${pillar.id}`)}
                      style={{
                        left: `${left.toFixed(1)}px`,
                        top: `${top.toFixed(1)}px`,
                        backgroundImage:
                          "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 60%)",
                      }}
                      className={`absolute w-[76px] h-[76px] rounded-full ${pillar.tintClass} border border-white/60 flex flex-col items-center justify-center text-center p-1.5 shadow-[inset_0_2px_6px_rgba(255,255,255,0.8),inset_0_-8px_14px_rgba(111,78,55,0.16),0_10px_20px_-6px_rgba(111,78,55,0.22)] active:scale-95 transition-[box-shadow,border-color,scale] duration-200 will-change-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary`}
                    >
                      <span className="font-label text-[9px] leading-none text-on-surface tabular-nums">
                        {pillar.num}
                      </span>
                      <span className="mt-0.5 font-display text-[11px] leading-[1.1] text-on-surface">
                        {pillar.title}
                      </span>
                    </a>
                  );
                })}
              </div>

              {/* Central 3D Sphere (upright, anchored at centre) */}
              <div
                className="pointer-events-none absolute z-10 w-[120px] h-[120px] rounded-full border border-white/70 flex items-center justify-center p-3 text-center shadow-[inset_0_3px_10px_rgba(255,255,255,0.85),inset_0_-10px_20px_rgba(111,78,55,0.18),0_16px_36px_-10px_rgba(111,78,55,0.3)]"
                style={{
                  background:
                    "radial-gradient(circle at 32% 26%, rgba(255,255,255,0.9) 0%, rgba(237,227,216,0.95) 48%, rgba(214,196,178,0.98) 100%)",
                }}
              >
                <span className="font-display italic text-[14px] leading-[1.2] text-on-surface">
                  A personal encounter with Jesus
                </span>
              </div>
            </div>

            {/* Desktop & tablet radial orbit diagram */}
            <div
              ref={orbitRef}
              className="hidden md:flex relative w-[560px] h-[560px] items-center justify-center shrink-0"
              style={{ perspective: "1100px" }}
            >
              {/* Rotating 3D orbital plane */}
              <div
                ref={orbitRingRef}
                className="relative w-full h-full flex items-center justify-center will-change-transform"
                style={{ transformStyle: "preserve-3d" }}
              >
                <svg
                  className="pointer-events-none absolute inset-0 w-full h-full"
                  viewBox="0 0 560 560"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="280"
                    cy="280"
                    r="204"
                    stroke="#6F4E37"
                    strokeOpacity="0.22"
                    strokeWidth="1"
                  />
                  <circle
                    cx="280"
                    cy="280"
                    r="144"
                    stroke="#6F4E37"
                    strokeOpacity="0.08"
                    strokeWidth="1"
                    strokeDasharray="3 5"
                  />
                  <line
                    x1="280"
                    y1="280"
                    x2="280"
                    y2="76"
                    stroke="#6F4E37"
                    strokeOpacity="0.25"
                    strokeWidth="1"
                  />
                  <line
                    x1="280"
                    y1="280"
                    x2="456.7"
                    y2="178"
                    stroke="#6F4E37"
                    strokeOpacity="0.25"
                    strokeWidth="1"
                  />
                  <line
                    x1="280"
                    y1="280"
                    x2="456.7"
                    y2="382"
                    stroke="#6F4E37"
                    strokeOpacity="0.25"
                    strokeWidth="1"
                  />
                  <line
                    x1="280"
                    y1="280"
                    x2="280"
                    y2="484"
                    stroke="#6F4E37"
                    strokeOpacity="0.25"
                    strokeWidth="1"
                  />
                  <line
                    x1="280"
                    y1="280"
                    x2="103.3"
                    y2="382"
                    stroke="#6F4E37"
                    strokeOpacity="0.25"
                    strokeWidth="1"
                  />
                  <line
                    x1="280"
                    y1="280"
                    x2="103.3"
                    y2="178"
                    stroke="#6F4E37"
                    strokeOpacity="0.25"
                    strokeWidth="1"
                  />
                </svg>

                {/* 6 Orbiting 3D Spheres */}
                {PILLAR_CHAPTERS.map((pillar, idx) => (
                  <a
                    key={pillar.id}
                    ref={(el) => {
                      orbitNodeRefs.current[idx] = el;
                    }}
                    href={`#${pillar.id}`}
                    onClick={(e) => handleAnchorClick(e, `#${pillar.id}`)}
                    className={`${ORBIT_NODE_POSITIONS[idx]} absolute w-[120px] h-[120px] rounded-full ${pillar.tintClass} border border-white/60 flex flex-col items-center justify-center text-center p-gutter-sm shadow-[inset_0_3px_8px_rgba(255,255,255,0.8),inset_0_-10px_18px_rgba(111,78,55,0.16),0_14px_28px_-8px_rgba(111,78,55,0.22)] hover:border-primary/50 hover:scale-105 hover:shadow-[inset_0_3px_10px_rgba(255,255,255,0.9),inset_0_-10px_20px_rgba(111,78,55,0.2),0_20px_36px_-10px_rgba(111,78,55,0.3)] transition-[box-shadow,border-color,scale] duration-300 will-change-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary`}
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 60%)",
                    }}
                  >
                    <span className="font-label text-label-xs text-on-surface tabular-nums">
                      {pillar.num}
                    </span>
                    <span className="mt-0.5 font-display text-[15px] leading-[1.15] text-on-surface">
                      {pillar.title}
                    </span>
                  </a>
                ))}
              </div>

              {/* Central 3D Sphere (upright, anchored at centre) */}
              <div
                className="pointer-events-none absolute z-10 w-[196px] h-[196px] rounded-full border border-white/70 flex items-center justify-center p-gutter-lg text-center shadow-[inset_0_4px_12px_rgba(255,255,255,0.85),inset_0_-14px_26px_rgba(111,78,55,0.18),0_22px_48px_-12px_rgba(111,78,55,0.32)]"
                style={{
                  background:
                    "radial-gradient(circle at 32% 26%, rgba(255,255,255,0.9) 0%, rgba(237,227,216,0.95) 48%, rgba(214,196,178,0.98) 100%)",
                }}
              >
                <span className="font-display italic text-[22px] leading-[1.25] text-on-surface">
                  A personal encounter with Jesus
                </span>
              </div>
            </div>
          </div>

          {/* Right flanking paragraph */}
          <div className="lg:col-span-3">
            <p className="font-body text-body-md text-on-surface text-pretty">
              Each one strengthens the others. Prayer opens us to the Word; the
              Word leads us to the Sacraments; grace draws us into fellowship,
              mission and love for the poor.
            </p>
          </div>
        </div>
      </section>

      {/* 4. THE PILLARS AT A GLANCE (horizontal accordion on lg+, stacked cards on mobile/tablet) */}
      <section
        id="at-a-glance"
        className="px-5 md:px-12 lg:px-16 xl:px-[120px] pt-24 lg:pt-[140px]"
      >
        <div className="border-t border-primary/30 pt-gutter-md flex flex-wrap items-center justify-between gap-2">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            03 — AT A GLANCE
          </span>
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            06 PILLARS · ONE WAY OF LIFE
          </span>
        </div>

        <h2 className="mt-gutter-lg font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.1] tracking-[-0.02em] text-on-surface">
          Six pillars, <em className="italic">one life</em>
        </h2>

        {/* Mobile/Tablet Interactive Stack */}
        <div className="mt-8 lg:hidden flex flex-col gap-3">
          {PILLAR_CHAPTERS.map((pillar) => {
            const isExpanded = expandedId === pillar.id;
            return (
              <div
                key={pillar.id}
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                onClick={() => setExpandedId(isExpanded ? "" : pillar.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setExpandedId(isExpanded ? "" : pillar.id);
                  }
                }}
                className={`relative rounded-[20px] ${pillar.tintClass} border ${
                  isExpanded
                    ? "border-primary/35 shadow-[0_12px_28px_-10px_rgba(111,78,55,0.16)]"
                    : "border-primary/15"
                } p-6 transition-[border-color,box-shadow,transform] duration-300 ease-out cursor-pointer`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-[32px] leading-none text-on-surface tabular-nums">
                      {pillar.num}
                    </span>
                    <span className="font-display text-[24px] leading-tight text-on-surface">
                      {pillar.title}
                    </span>
                  </div>
                  <span
                    className={`w-9 h-9 rounded-full border border-primary/35 flex items-center justify-center font-body text-body-md text-on-surface shrink-0 transition-transform duration-300 ease-out ${
                      isExpanded ? "rotate-180 bg-primary/5" : "rotate-0"
                    }`}
                  >
                    {isExpanded ? "−" : "+"}
                  </span>
                </div>

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                    isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="mt-4 pt-4 border-t border-primary/15">
                      <span className="font-label text-label-xs uppercase text-on-surface-muted block">
                        {pillar.tag}
                      </span>
                      <p className="mt-2 font-body text-body-sm text-on-surface text-pretty">
                        {pillar.essence}
                      </p>
                      <a
                        href={`#${pillar.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAnchorClick(e, `#${pillar.id}`);
                        }}
                        className="mt-4 inline-flex items-center gap-3 font-label text-label-sm uppercase text-on-surface"
                      >
                        <span>READ THE CHAPTER ↓</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Horizontal Accordion */}
        <div
          className="hidden lg:flex mt-10 h-[520px] items-stretch gap-[12px]"
          role="region"
          aria-label="The Six Pillars overview"
        >
          {PILLAR_CHAPTERS.map((pillar) => {
            const isExpanded = expandedId === pillar.id;
            return (
              <div
                key={pillar.id}
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                aria-label={`${pillar.num} ${pillar.title}`}
                onClick={() => {
                  if (!isExpanded) setExpandedId(pillar.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setExpandedId(pillar.id);
                  }
                }}
                className={`accordion-panel ${isExpanded ? "is-expanded shadow-[0_18px_40px_-14px_rgba(111,78,55,0.2)]" : ""} ${pillar.tintClass} ${isExpanded ? "p-gutter-xl" : "p-gutter-lg"} flex flex-col justify-between transition-[flex-grow,padding,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary`}
              >
                <svg
                  className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
                  viewBox={isExpanded ? "0 0 468 520" : "0 0 140 520"}
                  fill="none"
                  aria-hidden="true"
                >
                  {isExpanded ? (
                    <>
                      <circle
                        cx="380"
                        cy="110"
                        r="140"
                        stroke="#6F4E37"
                        strokeOpacity="0.22"
                        strokeWidth="1"
                      />
                      <circle
                        cx="380"
                        cy="110"
                        r="200"
                        stroke="#6F4E37"
                        strokeOpacity="0.14"
                        strokeWidth="1"
                      />
                    </>
                  ) : (
                    <circle
                      cx="70"
                      cy="260"
                      r="110"
                      stroke="#6F4E37"
                      strokeOpacity="0.18"
                      strokeWidth="1"
                    />
                  )}
                </svg>

                <div className="accordion-glass-overlay" aria-hidden="true" />

                {isExpanded ? (
                  <div className="relative z-10 h-full flex flex-col justify-between">
                    <div className="sculpted-accordion-num select-none tabular-nums">
                      {pillar.num}
                    </div>
                    <div>
                      <span className="font-label text-label-sm uppercase text-on-surface-muted block">
                        {pillar.tag}
                      </span>
                      <h3 className="mt-gutter-xs font-display text-[44px] xl:text-[48px] leading-[1.05] tracking-[-1px] text-on-surface">
                        {pillar.title}
                      </h3>
                      <p className="mt-gutter-md font-body text-body-sm text-on-surface max-w-[360px] text-pretty">
                        {pillar.essence}
                      </p>
                      <a
                        href={`#${pillar.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAnchorClick(e, `#${pillar.id}`);
                        }}
                        className="mt-gutter-lg inline-flex items-center gap-gutter-md font-label text-label-sm uppercase text-on-surface hover:text-on-secondary transition-colors"
                      >
                        <span>READ THE CHAPTER ↓</span>
                        <span
                          className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center text-body-sm"
                          aria-hidden="true"
                        >
                          ↓
                        </span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="relative z-10 h-full flex flex-col items-center justify-between py-gutter-sm">
                    <span className="font-display text-[40px] leading-none text-on-surface tabular-nums">
                      {pillar.num}
                    </span>
                    <span className="vertical-pillar-title text-on-surface">
                      {pillar.title}
                    </span>
                    <span className="accordion-plus w-10 h-10 rounded-full border border-primary/40 flex items-center justify-center font-body text-body-md text-on-surface transition-colors">
                      +
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. THE SIX CHAPTERS (core of the page) */}
      <section className="px-5 md:px-12 lg:px-16 xl:px-[120px] pt-28 lg:pt-[160px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-gutter-lg items-start">
          {/* STICKY CHAPTER RAIL (Columns 1-2 on lg+) */}
          <aside
            className="hidden lg:block lg:col-span-2 sticky top-28 self-start pt-4"
            aria-label="Chapter index"
          >
            <div className="relative pl-gutter-md border-l border-primary/25">
              {/* Vertical progress fill */}
              <div
                className="absolute left-[-1px] top-0 w-px bg-primary transition-all duration-300"
                style={{ height: `${railProgressPct}%` }}
              />

              <nav aria-label="Six Pillars Chapters">
                <ul className="flex flex-col gap-gutter-lg">
                  {PILLAR_CHAPTERS.map((pillar) => {
                    const isActive = activeChapterId === pillar.id;
                    return (
                      <li key={pillar.id}>
                        <a
                          href={`#${pillar.id}`}
                          onClick={(e) => handleAnchorClick(e, `#${pillar.id}`)}
                          className={`rail-item ${isActive ? "is-active" : ""} min-h-[44px] inline-flex items-center gap-gutter-sm`}
                        >
                          <span className="rail-item-line" aria-hidden="true" />
                          <span
                            className={`rail-item-label font-label text-label-sm uppercase ${
                              isActive
                                ? "text-on-surface"
                                : "text-on-surface-muted"
                            }`}
                          >
                            {pillar.num} {pillar.title}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>
          </aside>

          {/* CHAPTER CONTENT AREA (Columns 3-12) */}
          <div className="lg:col-span-10 flex flex-col gap-24 lg:gap-[160px]">
            {PILLAR_CHAPTERS.map((chapter) => {
              const imageEl = (
                <div className="lg:col-span-5">
                  <div className="relative w-full h-[360px] sm:h-[460px] lg:h-[575px] rounded-3xl overflow-hidden">
                    <Image
                      src={chapter.imageSrc}
                      alt={chapter.imageAlt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 480px"
                      className="editorial-photo object-cover"
                    />
                  </div>
                </div>
              );

              const quoteEl = (
                <div
                  className={`lg:col-span-5 ${
                    chapter.imageSide === "left"
                      ? "lg:pl-gutter-lg"
                      : "lg:pr-gutter-lg"
                  }`}
                >
                  <div
                    className="font-display text-[72px] lg:text-[96px] leading-[0.7] text-primary/25 select-none"
                    aria-hidden="true"
                  >
                    “
                  </div>
                  <blockquote className="mt-gutter-xs font-display text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.3] tracking-[-0.012em] italic text-on-surface text-balance">
                    {chapter.quote}
                  </blockquote>
                  <cite className="mt-gutter-lg block not-italic font-label text-label-sm uppercase text-on-surface-muted">
                    {chapter.citation}
                  </cite>
                </div>
              );

              return (
                <article
                  key={chapter.id}
                  id={chapter.id}
                  data-chapter={chapter.id}
                  className={`${chapter.washClass} border-t border-primary/30 pt-10 lg:pt-14 rounded-3xl scroll-mt-24`}
                >
                  {/* a) Opening Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-10 gap-4 lg:gap-gutter-lg items-end">
                    <div className="lg:col-span-3">
                      <div className="sculpted-chapter-num select-none tabular-nums">
                        {chapter.num}
                      </div>
                    </div>
                    <div className="lg:col-span-7 pb-2">
                      <span className="font-label text-label-sm uppercase text-on-surface-muted block">
                        {chapter.tag}
                      </span>
                      <h2 className="mt-gutter-xs font-display text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.94] tracking-[-0.025em] text-on-surface">
                        {chapter.title}
                      </h2>
                      <p className="mt-gutter-md font-display text-[22px] lg:text-[26px] leading-[1.3] tracking-[-0.3px] italic text-on-surface-muted">
                        {chapter.essence}
                      </p>
                    </div>
                  </div>

                  {/* b) Image + Scripture Row (alternating sides on lg+) */}
                  <div className="mt-10 lg:mt-14 grid grid-cols-1 lg:grid-cols-10 gap-8 lg:gap-gutter-xl items-center">
                    {chapter.imageSide === "left" ? (
                      <>
                        {imageEl}
                        {quoteEl}
                      </>
                    ) : (
                      <>
                        <div className="order-2 lg:order-1 lg:col-span-5 lg:pr-gutter-lg">
                          <div
                            className="font-display text-[72px] lg:text-[96px] leading-[0.7] text-primary/25 select-none"
                            aria-hidden="true"
                          >
                            “
                          </div>
                          <blockquote className="mt-gutter-xs font-display text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.3] tracking-[-0.012em] italic text-on-surface text-balance">
                            {chapter.quote}
                          </blockquote>
                          <cite className="mt-gutter-lg block not-italic font-label text-label-sm uppercase text-on-surface-muted">
                            {chapter.citation}
                          </cite>
                        </div>
                        <div className="order-1 lg:order-2 lg:col-span-5">
                          <div className="relative w-full h-[360px] sm:h-[460px] lg:h-[575px] rounded-3xl overflow-hidden">
                            <Image
                              src={chapter.imageSrc}
                              alt={chapter.imageAlt}
                              fill
                              sizes="(max-width: 1024px) 100vw, 480px"
                              className="editorial-photo object-cover"
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* c) Meaning + Practice Row */}
                  <div className="mt-10 lg:mt-14 grid grid-cols-1 lg:grid-cols-10 gap-8 lg:gap-gutter-xl items-start">
                    <div className="lg:col-span-5 lg:pr-gutter-md">
                      <span className="font-label text-label-sm uppercase text-on-surface-muted block">
                        WHAT IT MEANS
                      </span>
                      <p className="mt-gutter-md font-body text-body-md text-on-surface text-pretty">
                        {chapter.meaning}
                      </p>
                    </div>
                    <div className="lg:col-span-5">
                      <span className="font-label text-label-sm uppercase text-on-surface-muted block">
                        HOW WE LIVE IT
                      </span>
                      <div className="mt-gutter-md border-t border-primary/25 divide-y divide-primary/25">
                        {chapter.practices.map((practice) => (
                          <div
                            key={practice.num}
                            className="py-gutter-md flex items-baseline gap-gutter-md"
                          >
                            <span className="font-label text-label-sm text-on-surface-muted tabular-nums shrink-0">
                              {practice.num}
                            </span>
                            <div>
                              <h3 className="font-title text-title-md text-on-surface">
                                {practice.title}
                              </h3>
                              <p className="mt-1 font-body text-body-xs text-on-surface-muted">
                                {practice.description}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* d) Action Row */}
                  <div className="mt-10 lg:mt-12 grid grid-cols-1 lg:grid-cols-10 gap-8 lg:gap-gutter-xl items-stretch">
                    <div className="lg:col-span-5 bg-warm-sand rounded-2xl p-gutter-lg flex flex-col justify-between">
                      <div className="flex items-center gap-gutter-sm">
                        <svg
                          className="text-on-surface-muted shrink-0"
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
                          <path d="M12 2v8" />
                          <path d="m4.93 10.93 1.41 1.41" />
                          <path d="M2 18h2" />
                          <path d="M20 18h2" />
                          <path d="m19.07 10.93-1.41 1.41" />
                          <path d="M22 22H2" />
                          <path d="m8 6 4-4 4 4" />
                          <path d="M16 18a4 4 0 0 0-8 0" />
                        </svg>
                        <span className="font-label text-label-sm uppercase text-on-surface-muted">
                          START TODAY
                        </span>
                      </div>
                      <p className="mt-gutter-md font-display text-[22px] leading-[1.35] tracking-[-0.3px] text-on-surface">
                        {chapter.startToday}
                      </p>
                    </div>

                    <div className="lg:col-span-5 flex flex-col justify-between">
                      <span className="font-label text-label-sm uppercase text-on-surface-muted block">
                        EXPERIENCE IT IN PALA
                      </span>
                      <div className="mt-gutter-sm border-t border-primary/25 divide-y divide-primary/25">
                        {chapter.experienceLinks.map((expLink) => (
                          <Link
                            key={expLink.label}
                            href={expLink.href}
                            className="pala-link min-h-[44px] py-2.5 flex items-center justify-between font-meta text-meta-md text-on-surface border-b border-transparent"
                          >
                            <span>{expLink.label}</span>
                            <span className="pala-arrow" aria-hidden="true">
                              ↗
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. BEGIN YOUR JOURNEY (closing) */}
      <section
        id="download-guide"
        className="px-5 md:px-12 lg:px-16 xl:px-[120px] pt-28 lg:pt-[160px] pb-24 lg:pb-[120px]"
      >
        <div className="border-t border-primary/30 pt-gutter-md flex items-center justify-between">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            04 — BEGIN
          </span>
        </div>

        <h2 className="mt-gutter-lg font-display text-[clamp(2.25rem,5vw,4rem)] leading-none tracking-[-1.5px] text-on-surface text-balance">
          Every pillar begins <em className="italic">with one step.</em>
        </h2>

        {/* Ruled three-column row (divided by vertical hairlines, no cards) */}
        <div className="mt-10 lg:mt-12 border-t border-b border-primary/30 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-primary/25">
          {BEGIN_JOURNEY_CARDS.map((card) => (
            <Link
              key={card.num}
              href={card.href}
              className="zebra-sweep-cell p-6 lg:p-gutter-xl flex flex-col justify-between min-h-[220px] lg:min-h-[260px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <div className="zebra-sweep-overlay" aria-hidden="true" />
              <div className="relative z-10">
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums block">
                  {card.num}
                </span>
                <h3 className="mt-gutter-md font-display text-[26px] lg:text-[28px] leading-[1.2] tracking-[-0.4px] text-on-surface">
                  {card.title}
                </h3>
                <p className="mt-gutter-sm font-body text-body-xs text-on-surface-muted text-pretty">
                  {card.description}
                </p>
              </div>
              <div className="relative z-10 mt-gutter-xl flex items-center justify-between">
                <span className="font-label text-label-sm uppercase text-on-surface">
                  {card.cta}
                </span>
                <span
                  className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-body-sm"
                  aria-hidden="true"
                >
                  ↗
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
