"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { MaskHeading } from "@/components/motion/MaskHeading";
import { Reveal } from "@/components/motion/Reveal";
import { SectionIndex } from "@/components/motion/SectionIndex";
import {
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_STAGGER,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

export function ExploreMoreSection() {
  const gridRef = useRef<HTMLDivElement>(null);
  const { prefersReducedMotion } = useMotionPrefs();
  const [gridVisible, setGridVisible] = useState(true);

  useEffect(() => {
    const el = gridRef.current;
    if (!el || prefersReducedMotion) {
      setGridVisible(true);
      return;
    }

    if (el.getBoundingClientRect().top < window.innerHeight * 0.94) {
      setGridVisible(true);
      return;
    }

    setGridVisible(false);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setGridVisible(true);
          observer.disconnect();
        }
      },
      { threshold: MOTION_VIEWPORT.threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const drawTransition = {
    duration: prefersReducedMotion
      ? MOTION_DURATIONS.reduced
      : MOTION_DURATIONS.slow,
    ease: MOTION_EASINGS.reveal,
  };

  return (
    <section id="explore" className="w-full editorial-bg">
      <div className="w-full px-5 md:px-12 lg:px-16 xl:px-20 py-[var(--spacing-section-py)]">
        {/* 3. HEADER ROW */}
        <header>
          <div className="border-t border-primary/30 pt-gutter-md flex flex-wrap items-center justify-between gap-2">
            <SectionIndex
              target={8}
              label="EXPLORE MORE"
              className="font-label text-label-sm uppercase text-on-surface-muted"
            />
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              FOUR WAYS TO GO DEEPER
            </span>
          </div>

          <MaskHeading className="mt-gutter-xl font-display text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] text-on-surface">
            There’s more to <em className="italic">discover.</em>
          </MaskHeading>
        </header>

        {/* 4. THE 2x2 GRID: RULED CELLS (single column below md with 24px padding) */}
        <div
          ref={gridRef}
          className="relative mt-10 lg:mt-section-gap grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-primary/30 border-t border-b md:border-t-0 md:border-b-0 border-primary/30"
        >
          {/* Animated hairline grid overlay */}
          <svg
            className="hidden md:block pointer-events-none absolute inset-0 w-full h-full z-20"
            viewBox="0 0 1000 560"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <motion.line
              x1="0"
              y1="0.5"
              x2="1000"
              y2="0.5"
              stroke="rgba(111, 78, 55, 0.3)"
              strokeWidth="1"
              initial={false}
              animate={{
                pathLength: gridVisible ? 1 : 0,
              }}
              transition={drawTransition}
            />
            <motion.line
              x1="0"
              y1="280"
              x2="1000"
              y2="280"
              stroke="rgba(111, 78, 55, 0.3)"
              strokeWidth="1"
              initial={false}
              animate={{
                pathLength: gridVisible ? 1 : 0,
              }}
              transition={{ ...drawTransition, delay: prefersReducedMotion ? 0 : 0.12 }}
            />
            <motion.line
              x1="0"
              y1="559.5"
              x2="1000"
              y2="559.5"
              stroke="rgba(111, 78, 55, 0.3)"
              strokeWidth="1"
              initial={false}
              animate={{
                pathLength: gridVisible ? 1 : 0,
              }}
              transition={{ ...drawTransition, delay: prefersReducedMotion ? 0 : 0.2 }}
            />
            <motion.line
              x1="500"
              y1="0"
              x2="500"
              y2="560"
              stroke="rgba(111, 78, 55, 0.3)"
              strokeWidth="1"
              className="hidden md:block"
              initial={false}
              animate={{
                pathLength: gridVisible ? 1 : 0,
              }}
              transition={{ ...drawTransition, delay: prefersReducedMotion ? 0 : 0.16 }}
            />
          </svg>

          {/* CELL 01: Check Out Our Materials */}
          <Reveal direction="fade" delay={0}>
            <Link
              href="/materials"
              className="zebra-cell tint-sand min-h-[220px] lg:min-h-[280px] p-6 lg:p-12 flex flex-col justify-between group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
            >
              <div className="zebra-overlay" aria-hidden="true" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                  01
                </span>
                <svg
                  className="text-on-surface-muted group-hover:text-on-surface transition-colors"
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 7v14" />
                  <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
                </svg>
              </div>

              <div className="relative z-10 my-gutter-lg">
                <h3 className="font-headline text-headline-md text-on-surface group-hover:translate-x-1 transition-transform">
                  Check Out Our Materials
                </h3>
                <p className="mt-gutter-sm font-meta text-meta-md text-on-surface-muted max-w-[380px] text-pretty">
                  Spiritual resources, formation guides and publications for your
                  journey.
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-gutter-md">
                <span className="font-label text-label-md uppercase text-on-surface">
                  EXPLORE MATERIALS
                </span>
                <span
                  className="w-11 h-11 rounded-full border border-primary/40 flex items-center justify-center text-base leading-none text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-colors"
                  aria-hidden="true"
                >
                  <span className="inline-block transition-transform duration-300 group-hover:-rotate-45">
                    →
                  </span>
                </span>
              </div>
            </Link>
          </Reveal>

          {/* CELL 02: Have a Prayer Request? */}
          <Reveal direction="fade" delay={MOTION_STAGGER.default}>
            <a
              href="#prayer-corner"
              onClick={(e) => {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("jy:focus-prayer-input"));
              }}
              className="zebra-cell tint-lavender min-h-[220px] lg:min-h-[280px] p-6 lg:p-12 flex flex-col justify-between group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
            >
              <div className="zebra-overlay" aria-hidden="true" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                  02
                </span>
                <svg
                  className="text-on-surface-muted group-hover:text-on-surface transition-colors"
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16" />
                  <path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" />
                  <path d="m2 15 6 6" />
                  <path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 2 3l2.5 2.5Z" />
                </svg>
              </div>

              <div className="relative z-10 my-gutter-lg">
                <h3 className="font-headline text-headline-md text-on-surface group-hover:translate-x-1 transition-transform">
                  Have a Prayer Request?
                </h3>
                <p className="mt-gutter-sm font-meta text-meta-md text-on-surface-muted max-w-[380px] text-pretty">
                  Share your intentions, and our community will hold them in
                  prayer.
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-gutter-md">
                <span className="font-label text-label-md uppercase text-on-surface">
                  SUBMIT A PRAYER REQUEST
                </span>
                <span
                  className="w-11 h-11 rounded-full border border-primary/40 flex items-center justify-center text-base leading-none text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-colors"
                  aria-hidden="true"
                >
                  <span className="inline-block transition-transform duration-300 group-hover:-rotate-45">
                    →
                  </span>
                </span>
              </div>
            </a>
          </Reveal>

          {/* CELL 03: Contact Us */}
          <Reveal direction="fade" delay={MOTION_STAGGER.default * 2}>
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("jy:focus-contact-form"));
              }}
              className="zebra-cell tint-platinum min-h-[220px] lg:min-h-[280px] p-6 lg:p-12 flex flex-col justify-between group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
            >
              <div className="zebra-overlay" aria-hidden="true" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                  03
                </span>
                <svg
                  className="text-on-surface-muted group-hover:text-on-surface transition-colors"
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
                </svg>
              </div>

              <div className="relative z-10 my-gutter-lg">
                <h3 className="font-headline text-headline-md text-on-surface group-hover:translate-x-1 transition-transform">
                  Contact Us
                </h3>
                <p className="mt-gutter-sm font-meta text-meta-md text-on-surface-muted max-w-[380px] text-pretty">
                  Questions or need support? Our team is always happy to help.
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-gutter-md">
                <span className="font-label text-label-md uppercase text-on-surface">
                  GET IN TOUCH
                </span>
                <span
                  className="w-11 h-11 rounded-full border border-primary/40 flex items-center justify-center text-base leading-none text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-colors"
                  aria-hidden="true"
                >
                  <span className="inline-block transition-transform duration-300 group-hover:-rotate-45">
                    →
                  </span>
                </span>
              </div>
            </a>
          </Reveal>

          {/* CELL 04: Check Out the Gallery */}
          <Reveal direction="fade" delay={MOTION_STAGGER.default * 3}>
            <Link
              href="/gallery"
              className="zebra-cell tint-mocha min-h-[220px] lg:min-h-[280px] p-6 lg:p-12 flex flex-col justify-between group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
            >
              <div className="zebra-overlay" aria-hidden="true" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                  04
                </span>
                <svg
                  className="text-on-surface-muted group-hover:text-on-surface transition-colors"
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 22H4a2 2 0 0 1-2-2V6" />
                  <path d="m22 13-1.296-1.296a2.41 2.41 0 0 0-3.408 0L11 18" />
                  <circle cx="12" cy="8" r="2" />
                  <rect width="16" height="16" x="6" y="2" rx="2" />
                </svg>
              </div>

              <div className="relative z-10 my-gutter-lg">
                <h3 className="font-headline text-headline-md text-on-surface group-hover:translate-x-1 transition-transform">
                  Check Out the Gallery
                </h3>
                <p className="mt-gutter-sm font-meta text-meta-md text-on-surface-muted max-w-[380px] text-pretty">
                  Photographs and memories from our gatherings, events and
                  community life.
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-gutter-md">
                <span className="font-label text-label-md uppercase text-on-surface">
                  EXPLORE GALLERY
                </span>
                <span
                  className="w-11 h-11 rounded-full border border-primary/40 flex items-center justify-center text-base leading-none text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-colors"
                  aria-hidden="true"
                >
                  <span className="inline-block transition-transform duration-300 group-hover:-rotate-45">
                    →
                  </span>
                </span>
              </div>
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
