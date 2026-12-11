"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal, RevealStaggerItem } from "@/components/motion/Reveal";
import { SectionIndex } from "@/components/motion/SectionIndex";
import { SPIRITUAL_PILLARS } from "@/lib/landing-data";
import {
  MOTION_DURATIONS,
  MOTION_STAGGER,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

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
  { text: "creative,", italic: true },
  { text: "and", italic: true },
  { text: "fulfilling", italic: true },
  { text: "life.", italic: false },
];

export function AboutPillarsSection() {
  const statementRef = useRef<HTMLHeadingElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const factRef = useRef<HTMLDivElement>(null);
  const [countValue, setCountValue] = useState(40);
  const hasCounted = useRef(false);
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
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  // Fact strip "40+": count-up 0 -> 40 over 1.2s when it enters
  useEffect(() => {
    const el = factRef.current;
    if (!el || hasCounted.current || prefersReducedMotion) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      hasCounted.current = true;
      setCountValue(40);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasCounted.current) {
          hasCounted.current = true;
          observer.disconnect();
          const durationMs = MOTION_DURATIONS.countUp * 1000;
          const start = performance.now();
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / durationMs);
            const eased = 1 - Math.pow(1 - p, 3);
            setCountValue(Math.round(eased * 40));
            if (p < 1) requestAnimationFrame(tick);
          };
          setCountValue(0);
          requestAnimationFrame(tick);
        }
      },
      { threshold: MOTION_VIEWPORT.threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  return (
    <section id="about" className="w-full editorial-bg">
      <div className="w-full px-5 md:px-12 lg:px-16 xl:px-20 py-[var(--spacing-section-py)]">
        {/* 3. SECTION HEADER ROW */}
        <header className="w-full border-t border-primary/30 pt-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionIndex
              target={2}
              label="ABOUT JESUS YOUTH"
              className="font-label text-label-sm uppercase text-on-surface-muted"
            />
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              AN INTERNATIONAL CATHOLIC MOVEMENT
            </span>
          </div>
        </header>

        {/* 4. EDITORIAL ABOUT BLOCK (4-col below md, 12-col on md+) */}
        <div className="mt-8 md:mt-about-gap grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-gutter-md items-start">
          {/* LEFT: Columns 1-7 */}
          <div className="md:col-span-7 md:pr-gutter-lg">
            <h2
              ref={statementRef}
              className="font-display text-[clamp(2rem,5vw,3.375rem)] leading-[1.08] text-on-surface text-balance"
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

            {/* Quiet fact strip: vertical stack with horizontal hairline below md */}
            <div
              ref={factRef}
              className="mt-8 md:mt-section-gap flex flex-col md:inline-flex md:flex-row items-stretch divide-y md:divide-y-0 md:divide-x divide-primary/30"
            >
              <div className="pb-4 md:pb-0 md:pr-gutter-lg lg:pr-gutter-xl flex flex-col justify-between">
                <span className="font-display text-[44px] sm:text-display-sm text-on-surface tabular-nums">
                  {countValue}+
                </span>
                <span className="mt-gutter-sm font-label text-label-sm uppercase text-on-surface-muted">
                  COUNTRIES WORLDWIDE
                </span>
              </div>
              <div className="pt-4 md:pt-0 md:pl-gutter-lg lg:pl-gutter-xl flex flex-col justify-between">
                <span className="font-label text-label-md uppercase text-on-surface md:pt-gutter-sm">
                  ✝ HOLY SEE
                </span>
                <span className="mt-gutter-sm font-label text-label-sm uppercase text-on-surface-muted">
                  OFFICIALLY APPROVED
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Columns 9-12 (16px spacing on mobile) */}
          <Reveal
            direction="up"
            stagger={MOTION_STAGGER.default}
            className="md:col-span-5 lg:col-span-4 lg:col-start-9 lg:pt-14 flex flex-col gap-4"
          >
            <p className="font-body text-[16px] md:text-body-md leading-[1.6] text-on-surface-muted text-pretty">
              This journey begins with a personal and loving encounter with
              Jesus Christ, and continues through joyful spirituality and
              fellowship within a community of like-minded friends.
            </p>
            <p className="font-body text-[16px] md:text-body-md leading-[1.6] text-on-surface-muted text-pretty">
              Every member is called to live out their faith daily by sharing
              the Good News in today&apos;s diverse environments and carrying
              forward the mission of the Church to the peripheries of the world.
            </p>
            <p className="font-body text-[16px] md:text-body-md leading-[1.6] text-on-surface-muted text-pretty">
              Approved by the Holy See, Jesus Youth is currently present in over
              40 countries worldwide.
            </p>
          </Reveal>
        </div>

        {/* 5. SUBSECTION HEADER: THE SIX SPIRITUAL PILLARS */}
        <div className="mt-16 lg:mt-pillars-gap">
          <Reveal direction="fade">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-primary/30 pb-gutter-md">
              <h3 className="font-headline text-headline-lg text-on-surface">
                The Six Spiritual Pillars
              </h3>
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                06 PILLARS · ONE WAY OF LIFE
              </span>
            </div>
          </Reveal>

          {/* 6. PILLAR CARDS: Horizontal snap track below md, grid on md+ */}
          <div
            tabIndex={0}
            aria-label="The Six Spiritual Pillars"
            className="mt-gutter-xl flex md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 -mx-5 px-5 md:mx-0 md:px-0 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            {SPIRITUAL_PILLARS.map((pillar, idx) => (
              <RevealStaggerItem
                key={pillar.num}
                index={idx}
                stagger={MOTION_STAGGER.default}
                className="w-[72vw] shrink-0 snap-start md:w-auto"
              >
                <a
                  href={pillar.href}
                  title={pillar.description}
                  className={`pillar-card ${pillar.gradientClass} relative h-[280px] sm:h-[320px] rounded-card p-gutter-md flex flex-col justify-between overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary`}
                >
                  <svg
                    className="pillar-rings pointer-events-none absolute inset-0 w-full h-full opacity-30"
                    viewBox="0 0 186 320"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx={idx % 2 === 0 ? 150 : 24}
                      cy={idx % 3 === 0 ? 180 : 140}
                      r="84"
                      stroke="#FFFFFF"
                      strokeWidth="1"
                    />
                    <circle
                      cx={idx % 2 === 0 ? 150 : 52}
                      cy={idx % 3 === 0 ? 180 : 165}
                      r="56"
                      stroke="#FFFFFF"
                      strokeWidth="1"
                    />
                  </svg>

                  <div className="relative z-10 flex flex-col items-start">
                    <span className="self-end font-label text-label-xs uppercase text-on-surface border border-primary/40 bg-warm-off-white/70 rounded-full px-2 py-0.5 whitespace-nowrap">
                      {pillar.tag}
                    </span>
                    <span className="mt-gutter-xs font-card text-[68px] sm:text-card-num pillar-num tabular-nums select-none">
                      {pillar.num}
                    </span>
                  </div>

                  <div className="relative z-10 flex items-end justify-between gap-gutter-xs">
                    <span className="font-title text-body-lg xl:text-title-md text-on-surface min-w-0">
                      {pillar.title}
                    </span>
                    <span className="pillar-arrow-btn shrink-0 w-9 h-9 rounded-full border border-primary flex items-center justify-center text-on-surface">
                      <span
                        className="pillar-arrow-glyph inline-block text-sm leading-none"
                        aria-hidden="true"
                      >
                        →
                      </span>
                    </span>
                  </div>
                </a>
              </RevealStaggerItem>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
