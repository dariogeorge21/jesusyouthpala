"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { MaskHeading } from "@/components/motion/MaskHeading";
import { Reveal } from "@/components/motion/Reveal";
import { SectionIndex } from "@/components/motion/SectionIndex";
import { RECENT_EVENTS, UPCOMING_EVENTS } from "@/lib/landing-data";
import {
  MOTION_DISTANCES,
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_STAGGER,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

const WARM_BLUR_DATA_URL =
  "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 5'%3E%3Crect width='4' height='5' fill='%23EDE3D8'/%3E%3C/svg%3E";

function ClipRevealFrame({
  children,
  delay = 0,
  className = "",
  parallaxStrength = 0.05,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  parallaxStrength?: number;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const { prefersReducedMotion } = useMotionPrefs();
  const [state, setState] = useState<"idle" | "hidden" | "visible">("idle");

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94 || prefersReducedMotion) {
      setState("visible");
      return;
    }

    setState("hidden");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setState("visible");
          observer.disconnect();
        }
      },
      { threshold: MOTION_VIEWPORT.threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const frame = frameRef.current;
      const inner = innerRef.current;
      if (!frame || !inner) return;

      const rect = frame.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom < 0 || rect.top > vh) return;

      const center = (rect.top + rect.height / 2 - vh / 2) / vh;
      const shiftPct = Math.max(-6, Math.min(6, center * parallaxStrength * 100));
      inner.style.transform = `translate3d(0, ${shiftPct.toFixed(2)}%, 0) scale(1.06)`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion, parallaxStrength]);

  const isHidden = state === "hidden";

  return (
    <motion.div
      ref={frameRef}
      className={`overflow-hidden rounded-card ${className}`}
      initial={false}
      animate={
        isHidden && !prefersReducedMotion
          ? { clipPath: "inset(100% 0% 0% 0%)", opacity: 0 }
          : { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }
      }
      transition={{
        duration: prefersReducedMotion
          ? MOTION_DURATIONS.reduced
          : MOTION_DURATIONS.imageReveal,
        delay: prefersReducedMotion || isHidden ? 0 : delay,
        ease: MOTION_EASINGS.reveal,
      }}
    >
      <div
        ref={innerRef}
        className="w-full h-full will-change-transform"
        style={prefersReducedMotion ? undefined : { transform: "scale(1.06)" }}
      >
        {children}
      </div>
    </motion.div>
  );
}

export function EventsSection() {
  return (
    <section id="activities" className="w-full editorial-bg">
      <div className="w-full px-5 md:px-12 lg:px-16 xl:px-20 py-[var(--spacing-section-py)]">
        {/* 4. HEADER ROW */}
        <header>
          <div className="border-t border-primary/30 pt-gutter-md flex flex-wrap items-center justify-between gap-2">
            <SectionIndex
              target={5}
              label="LIFE AT JESUS YOUTH PALA"
              className="font-label text-label-sm uppercase text-on-surface-muted"
            />
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              EVENTS &amp; ACTIVITIES
            </span>
          </div>

          <div className="mt-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-lg items-end">
            <div className="lg:col-span-7">
              <MaskHeading className="font-display text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] text-on-surface text-balance">
                Moments that <em className="italic">move us.</em>
              </MaskHeading>
              <Reveal direction="up" delay={MOTION_STAGGER.default}>
                <p className="mt-gutter-md font-body text-[16px] md:text-body-sm leading-[1.6] text-on-surface-muted max-w-[420px] text-pretty">
                  Retreats, conventions, outreach and celebrations: a glimpse of
                  the life we share.
                </p>
              </Reveal>
            </div>

            <Reveal
              direction="fade"
              delay={MOTION_STAGGER.default}
              className="lg:col-span-5 flex items-center lg:justify-end gap-gutter-md pb-1"
            >
              <a
                href="#explore"
                className="inline-flex items-center gap-gutter-md group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 group-hover:border-primary transition-colors">
                  EXPLORE ALL ACTIVITIES
                </span>
                <span
                  className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-base leading-none group-hover:bg-on-secondary transition-colors"
                  aria-hidden="true"
                >
                  ↗
                </span>
              </a>
            </Reveal>
          </div>
        </header>

        {/* 5. ZONE A: COMING UP (Staggered Editorial Spread) */}
        <div className="mt-16 lg:mt-pillars-gap">
          <div className="flex items-center gap-gutter-md pb-gutter-lg">
            <span className="w-8 h-[1px] bg-primary" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase text-on-surface">
              COMING UP
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-lg items-start">
            {/* EVENT A (Columns 1-7): Lead Feature */}
            <article className="lg:col-span-7 photo-frame">
              <a href={UPCOMING_EVENTS[0].href} className="block">
                <ClipRevealFrame parallaxStrength={0.05}>
                  <Image
                    src={UPCOMING_EVENTS[0].imageSrc}
                    alt={UPCOMING_EVENTS[0].imageAlt}
                    width={760}
                    height={540}
                    sizes="(max-width: 1023px) 100vw, 58vw"
                    placeholder="blur"
                    blurDataURL={WARM_BLUR_DATA_URL}
                    className="editorial-photo w-full aspect-[4/5] lg:aspect-auto lg:h-[540px] object-cover rounded-card"
                  />
                </ClipRevealFrame>
              </a>

              <Reveal
                direction="up"
                delay={MOTION_STAGGER.default}
                className="mt-gutter-lg border-t border-primary/25 pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-lg">
                  <div className="flex items-baseline gap-gutter-sm shrink-0">
                    <span className="font-display text-[44px] sm:text-display-sm text-on-surface tabular-nums">
                      {UPCOMING_EVENTS[0].day}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-label text-label-sm uppercase text-on-surface">
                        {UPCOMING_EVENTS[0].month}
                      </span>
                      <span className="font-meta text-meta-sm text-on-surface-muted">
                        {UPCOMING_EVENTS[0].weekday}
                      </span>
                    </div>
                  </div>

                  <span
                    className="h-12 w-[1px] bg-primary/25 shrink-0"
                    aria-hidden="true"
                  />

                  <div className="flex flex-col">
                    <h3 className="font-headline text-headline-md text-on-surface">
                      {UPCOMING_EVENTS[0].title}
                    </h3>
                    <p className="mt-1 font-body text-body-xs text-on-surface-muted">
                      {UPCOMING_EVENTS[0].meta}
                    </p>
                  </div>
                </div>

                <a
                  href={UPCOMING_EVENTS[0].href}
                  className="shrink-0 font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors"
                >
                  {UPCOMING_EVENTS[0].actionLabel}
                </a>
              </Reveal>
            </article>

            {/* EVENT B (Columns 8-12): Offset 96px lower on desktop, revealed with 80ms stagger delay */}
            <article className="lg:col-span-5 lg:mt-24 photo-frame">
              <a href={UPCOMING_EVENTS[1].href} className="block">
                <ClipRevealFrame
                  delay={MOTION_DISTANCES.eventOffsetDelay / 1000}
                  parallaxStrength={0.055}
                >
                  <Image
                    src={UPCOMING_EVENTS[1].imageSrc}
                    alt={UPCOMING_EVENTS[1].imageAlt}
                    width={540}
                    height={600}
                    sizes="(max-width: 1023px) 100vw, 40vw"
                    placeholder="blur"
                    blurDataURL={WARM_BLUR_DATA_URL}
                    className="editorial-photo w-full aspect-[4/5] lg:aspect-auto lg:h-[600px] object-cover rounded-card"
                  />
                </ClipRevealFrame>
              </a>

              <Reveal
                direction="up"
                delay={MOTION_DISTANCES.eventOffsetDelay / 1000 + MOTION_STAGGER.default}
                className="mt-gutter-lg border-t border-primary/25 pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm"
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <div className="flex items-baseline gap-gutter-xs shrink-0">
                    <span className="font-display text-[44px] sm:text-display-sm text-on-surface tabular-nums">
                      {UPCOMING_EVENTS[1].day}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-label text-label-sm uppercase text-on-surface">
                        {UPCOMING_EVENTS[1].month}
                      </span>
                      <span className="font-meta text-meta-sm text-on-surface-muted">
                        {UPCOMING_EVENTS[1].weekday}
                      </span>
                    </div>
                  </div>

                  <span
                    className="h-12 w-[1px] bg-primary/25 shrink-0"
                    aria-hidden="true"
                  />

                  <div className="flex flex-col min-w-0">
                    <h3 className="font-headline text-title-md text-on-surface">
                      {UPCOMING_EVENTS[1].title}
                    </h3>
                    <p className="mt-1 font-body text-body-xs text-on-surface-muted">
                      {UPCOMING_EVENTS[1].meta}
                    </p>
                  </div>
                </div>

                <a
                  href={UPCOMING_EVENTS[1].href}
                  className="shrink-0 font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors"
                >
                  {UPCOMING_EVENTS[1].actionLabel}
                </a>
              </Reveal>
            </article>
          </div>
        </div>

        {/* 6. ZONE B: RECENTLY HELD */}
        <div className="mt-16 lg:mt-pillars-gap">
          <div className="flex items-center gap-gutter-md pb-gutter-lg">
            <span className="w-8 h-[1px] bg-primary" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase text-on-surface">
              RECENTLY HELD
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-gutter-lg items-start">
            {RECENT_EVENTS.map((event, idx) => (
              <article key={event.id} className="md:col-span-6 photo-frame">
                <a href={event.href} className="block">
                  <ClipRevealFrame
                    delay={idx * MOTION_STAGGER.default}
                    parallaxStrength={0.045}
                  >
                    <Image
                      src={event.imageSrc}
                      alt={event.imageAlt}
                      width={588}
                      height={340}
                      sizes="(max-width: 767px) 100vw, 50vw"
                      placeholder="blur"
                      blurDataURL={WARM_BLUR_DATA_URL}
                      className="editorial-photo editorial-photo-recent w-full aspect-[3/2] md:aspect-auto md:h-[340px] object-cover rounded-card"
                    />
                  </ClipRevealFrame>
                </a>

                <Reveal
                  direction="up"
                  delay={idx * MOTION_STAGGER.default}
                  className="mt-gutter-md border-t border-primary/25 pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-md">
                    <span className="font-label text-label-sm uppercase text-on-surface-muted tabular-nums shrink-0">
                      {event.month}
                    </span>
                    <span
                      className="h-8 w-[1px] bg-primary/25 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col">
                      <h3 className="font-title text-title-md text-on-surface">
                        {event.title}
                      </h3>
                      <span className="font-meta text-meta-sm text-on-surface-muted">
                        {event.meta}
                      </span>
                    </div>
                  </div>
                  <a
                    href={event.href}
                    className="shrink-0 font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors"
                  >
                    {event.actionLabel}
                  </a>
                </Reveal>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
