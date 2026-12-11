"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { HeroHeader } from "@/components/hero/HeroHeader";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";
import {
  MOTION_DISTANCES,
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_STAGGER,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

const HeroThreeCanvas = dynamic(
  () =>
    import("@/components/hero/HeroThreeCanvas").then(
      (mod) => mod.HeroThreeCanvas
    ),
  { ssr: false }
);

export function HeroSection() {
  const frameRef = useRef<HTMLDivElement>(null);
  const typeRef = useRef<HTMLElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const cursorShiftRef = useRef({ x: 0, y: 0 });
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const frame = frameRef.current;
      const typeEl = typeRef.current;
      if (!frame || !typeEl) return;

      const rect = frame.getBoundingClientRect();
      const h = Math.max(1, frame.offsetHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / h));
      scrollProgressRef.current = progress;

      if (prefersReducedMotion) {
        typeEl.style.transform = "";
        typeEl.style.opacity = "";
        typeEl.style.filter = "";
        return;
      }

      // 0.92x scroll speed -> lockup trails slightly behind scroll
      const parallaxY = -rect.top * 0.08;
      const { x: cx, y: cy } = cursorShiftRef.current;
      typeEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${(cy + parallaxY).toFixed(1)}px, 0)`;

      // Hero exit: fade to 0.4 opacity and blur to 2px as hero leaves
      const exitStart = 0.35;
      const exitT = Math.min(1, Math.max(0, (progress - exitStart) / (1 - exitStart)));
      typeEl.style.opacity = String((1 - exitT * 0.6).toFixed(3));
      typeEl.style.filter = exitT > 0.01 ? `blur(${(exitT * 2).toFixed(2)}px)` : "none";
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  const handleParallaxMove = useCallback(
    (nx: number, ny: number, clientX: number, clientY: number) => {
      if (prefersReducedMotion || isTouchDevice) return;

      // Letters shift 0.5%
      const typeEl = typeRef.current;
      if (typeEl) {
        const shiftX = nx * (typeEl.offsetWidth * 0.005);
        const shiftY = ny * (typeEl.offsetHeight * 0.005);
        cursorShiftRef.current = { x: shiftX, y: shiftY };
        const parallaxY = scrollProgressRef.current * (frameRef.current?.offsetHeight ?? 800) * 0.08;
        typeEl.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${(shiftY + parallaxY).toFixed(1)}px, 0)`;
      }

      // Warm radial light sheen following cursor across letters, max 0.35 opacity
      const sheenEl = sheenRef.current;
      if (sheenEl && typeEl) {
        const rect = typeEl.getBoundingClientRect();
        const rx = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const ry = ((clientY - rect.top) / Math.max(1, rect.height)) * 100;
        sheenEl.style.backgroundImage = `radial-gradient(circle 320px at ${rx.toFixed(1)}% ${ry.toFixed(1)}%, rgba(237, 227, 216, 0.35) 0%, rgba(255, 255, 255, 0.14) 35%, rgba(247, 243, 238, 0) 70%)`;
      }
    },
    [prefersReducedMotion, isTouchDevice]
  );

  return (
    <div id="top" className="w-full bg-warm-off-white">
      <div
        ref={frameRef}
        id="hero-frame"
        className="relative w-full min-h-[100dvh] overflow-hidden bg-warm-off-white flex flex-col justify-between"
      >
        <motion.div
          className="pointer-events-none absolute inset-0 z-0"
          initial={prefersReducedMotion ? false : { scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            duration: prefersReducedMotion
              ? MOTION_DURATIONS.reduced
              : MOTION_DURATIONS.heroSculpture,
            ease: MOTION_EASINGS.reveal,
          }}
        >
          <HeroThreeCanvas
            frameRef={frameRef}
            onParallaxMove={handleParallaxMove}
            scrollProgressRef={scrollProgressRef}
          />
        </motion.div>

        <HeroHeader />

        {/* Main Editorial Composition */}
        <main className="relative z-20 w-full px-5 md:px-12 lg:px-16 xl:px-20 flex-1 flex flex-col justify-center py-6 md:py-0 lg:mt-8">
          <section
            ref={typeRef}
            id="parallax-type"
            aria-label="Jesus Youth Pala"
            className="relative w-full"
          >
            {/* Cursor-tracking warm radial highlight across letters (max 0.35 opacity) */}
            <div
              ref={sheenRef}
              className="pointer-events-none absolute -inset-6 z-20 mix-blend-soft-light hidden md:block"
              aria-hidden="true"
            />

            {/* Lockup Row 1: JESUS (left) and YOUTH (right) */}
            <motion.div
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: MOTION_DISTANCES.heroRise }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion
                  ? MOTION_DURATIONS.reduced
                  : MOTION_DURATIONS.heroLockup,
                ease: MOTION_EASINGS.reveal,
              }}
            >
              <div className="grid grid-cols-12 items-baseline gap-2 md:gap-4">
                <div className="col-span-6 flex justify-start min-w-0">
                  <h1 className="font-display text-[15.5vw] sm:text-[16.5vw] md:text-[11.5vw] lg:text-[12.5vw] xl:text-[clamp(10rem,13vw,13.125rem)] leading-[0.84] tracking-[-0.03em] uppercase sculpted-letter select-none min-w-0">
                    JESUS
                  </h1>
                </div>
                <div className="col-span-6 flex justify-end min-w-0">
                  <span
                    aria-hidden="true"
                    className="font-display text-[15.5vw] sm:text-[16.5vw] md:text-[11.5vw] lg:text-[12.5vw] xl:text-[clamp(10rem,13vw,13.125rem)] leading-[0.84] tracking-[-0.03em] uppercase sculpted-letter select-none min-w-0"
                  >
                    YOUTH
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Supporting Copy: 80ms stagger after lockup */}
            <motion.div
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: MOTION_DISTANCES.heroRise }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion
                  ? MOTION_DURATIONS.reduced
                  : MOTION_DURATIONS.base,
                delay: prefersReducedMotion ? 0 : MOTION_STAGGER.default,
                ease: MOTION_EASINGS.reveal,
              }}
              className="mt-6 md:mt-8 lg:mt-10 grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-start"
            >
              <div className="md:col-span-5 lg:col-span-4 max-w-[30ch] md:max-w-none">
                <div className="flex items-start gap-gutter-sm">
                  <span
                    className="w-6 h-[1px] bg-primary mt-1.5 shrink-0"
                    aria-hidden="true"
                  />
                  <p className="font-label text-label-xs uppercase text-on-surface-muted">
                    AN INTERNATIONAL CATHOLIC MOVEMENT
                    <br />
                    APPROVED BY THE HOLY SEE
                  </p>
                </div>
                <p className="mt-3.5 font-body text-body-sm leading-relaxed text-on-surface max-w-[30ch] text-pretty">
                  A worldwide missionary movement, discovering the joy of Christ
                  in the hearts of the youth.
                </p>
              </div>

              <div className="md:col-span-5 md:col-start-8 lg:col-span-4 lg:col-start-9 flex md:justify-end">
                <p className="font-display italic text-[17px] sm:text-title-md leading-snug text-on-surface md:text-right">
                  Friendships{" "}
                  <span className="text-on-surface-muted not-italic">·</span>{" "}
                  <br className="hidden md:inline" />
                  Spirituality{" "}
                  <span className="text-on-surface-muted not-italic">·</span>{" "}
                  <br className="hidden md:inline" />
                  Community
                </p>
              </div>
            </motion.div>

            {/* Row 2: PALA positioned at bottom of parent section, right above Scroll */}
            <motion.div
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: MOTION_DISTANCES.heroRise }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion
                  ? MOTION_DURATIONS.reduced
                  : MOTION_DURATIONS.heroLockup,
                delay: prefersReducedMotion ? 0 : MOTION_STAGGER.default,
                ease: MOTION_EASINGS.reveal,
              }}
              className="relative w-full mt-8 md:mt-10 lg:mt-12 flex items-center justify-center"
            >
              <span
                aria-hidden="true"
                className="font-display text-[26vw] sm:text-[27vw] md:text-[21vw] lg:text-[23vw] xl:text-[clamp(18rem,24vw,23.75rem)] leading-[0.82] tracking-[-0.03em] uppercase sculpted-letter select-none"
              >
                PALA
              </span>
            </motion.div>
          </section>
        </main>

        {/* Bottom Scroll Cue: hidden when viewport height is tight (< 390px) */}
        <footer className="relative z-30 w-full flex flex-col items-center pb-5 lg:pb-8 [@media(max-height:390px)]:hidden">
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              scrollTo("#about");
            }}
            className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-gutter-xs group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-xs"
          >
            <span className="font-label text-label-xs uppercase text-on-surface-muted group-hover:text-on-surface transition-colors">
              SCROLL
            </span>
            <span
              className="scroll-hairline w-[1px] h-10 bg-primary/70 block"
              aria-hidden="true"
            />
          </a>
        </footer>
      </div>
    </div>
  );
}
