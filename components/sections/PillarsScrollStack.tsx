"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";
import { SPIRITUAL_PILLARS } from "@/data/pillars/data";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

gsap.registerPlugin(ScrollTrigger);

export function PillarsScrollStack() {
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  const router = useRouter();
  const pathname = usePathname();
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadingPillarNum, setLoadingPillarNum] = useState<string | null>(null);
  const { prefersReducedMotion } = useMotionPrefs();
  const navTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setLoadingPillarNum(null));
    return () => window.cancelAnimationFrame(raf);
  }, [pathname]);

  useEffect(() => {
    const handlePageShow = () => setLoadingPillarNum(null);
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      if (navTimerRef.current !== null) window.clearTimeout(navTimerRef.current);
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    };
  }, []);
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
  }, [prefersReducedMotion, activeIndex]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || prefersReducedMotion || window.innerWidth >= 768) return;

    const total = SPIRITUAL_PILLARS.length;
    const ctx = gsap.context(() => {
      const updateCards = (progress: number) => {
        const clamped = Math.min(1, Math.max(0, progress));
        const continuousIdx = clamped * (total - 1);
        const nearestIdx = Math.min(total - 1, Math.round(continuousIdx));
        setActiveIndex((prev) => (prev === nearestIdx ? prev : nearestIdx));

        cardRefs.current.forEach((card, idx) => {
          if (!card) return;
          const delta = idx - continuousIdx;

          let translateY = 0;
          let scale = 1;
          let opacity = 1;
          let zIndex = 30;

          if (delta < 0) {
            const pastT = Math.min(1, Math.abs(delta));
            translateY = -36 * Math.min(1.6, Math.abs(delta));
            scale = 1 - 0.04 * pastT;
            opacity = Math.max(0.45, 1 - 0.35 * pastT);
            zIndex = Math.round(30 - Math.abs(delta) * 2);
            card.style.transformOrigin = "top center";
          } else if (delta > 0) {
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
          `+=${window.innerHeight * (window.innerWidth < 768 ? 2.8 : 3.8)}`,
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
  }, [prefersReducedMotion]);

  const scrollToPillar = (idx: number) => {
    if (prefersReducedMotion || !triggerRef.current) {
      setActiveIndex(idx);
      return;
    }

    const st = triggerRef.current;
    const ratio = idx / Math.max(1, SPIRITUAL_PILLARS.length - 1);
    const targetY = st.start + ratio * (st.end - st.start);
    scrollTo(targetY);
  };

  const activePillar = SPIRITUAL_PILLARS[activeIndex];
  const progressPct = ((activeIndex + 1) / SPIRITUAL_PILLARS.length) * 100;

  return (
    <div
      ref={stageRef}
      className="md:hidden mt-12 relative min-h-[100svh] w-full overflow-hidden flex items-center py-4"
    >
      <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-gutter-lg items-center">
        {/* LEFT ZONE: Pillar Index & Progress */}
        <aside className="lg:col-span-4 flex flex-col justify-between lg:min-h-[560px]">
          <div>
            <div className="border-t border-primary/30 pt-gutter-sm lg:pt-gutter-md flex items-center justify-between">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                06 PILLARS · ONE WAY OF LIFE
              </span>
              <span className="lg:hidden font-label text-label-xs uppercase text-on-surface tabular-nums">
                {activePillar.num} / 06
              </span>
            </div>

            <h3 className="mt-2.5 lg:mt-gutter-lg font-headline text-[28px] sm:text-[34px] lg:text-headline-lg text-on-surface">
              The Six Spiritual Pillars
            </h3>

            {/* Desktop Vertical Pillar Index (6 rows) */}
            <nav
              aria-label="Spiritual Pillars Index"
              className="hidden lg:block mt-gutter-xl border-t border-b border-primary/20 divide-y divide-primary/20"
            >
              {SPIRITUAL_PILLARS.map((pillar, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={pillar.num}
                    type="button"
                    onClick={() => scrollToPillar(idx)}
                    aria-current={isActive ? "true" : undefined}
                    className={`relative w-full py-2.5 flex items-center gap-gutter-sm text-left cursor-pointer transition-opacity ${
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
                      {pillar.num}
                    </span>
                    <span
                      className={`font-label text-label-md uppercase text-on-surface ${
                        isActive ? "font-semibold" : ""
                      }`}
                    >
                      {pillar.title}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Mobile Compact Horizontal Progress Bar */}
            <div className="lg:hidden mt-3 flex items-center gap-3">
              <div className="flex-1 h-[2px] bg-primary/20 overflow-hidden rounded-full">
                <div
                  className="h-full bg-primary transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${progressPct / 100})` }}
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
              {activePillar.num} / 06
            </span>
            <div className="flex-1 h-[1.5px] bg-primary/20 overflow-hidden">
              <div
                className="h-full bg-primary transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  scrollToPillar(
                    activeIndex === 0
                      ? SPIRITUAL_PILLARS.length - 1
                      : activeIndex - 1
                  )
                }
                aria-label="Previous pillar"
                className="w-8 h-8 rounded-full border border-primary/35 flex items-center justify-center text-xs text-on-surface hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() =>
                  scrollToPillar(
                    activeIndex === SPIRITUAL_PILLARS.length - 1
                      ? 0
                      : activeIndex + 1
                  )
                }
                aria-label="Next pillar"
                className="w-8 h-8 rounded-full border border-primary/35 flex items-center justify-center text-xs text-on-surface hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
              >
                →
              </button>
            </div>
          </div>
        </aside>

        {/* RIGHT ZONE: Scrubbed Pillar Card Stack (desktop & mobile) */}
        <div className="lg:col-span-8 relative h-[430px] sm:h-[460px] flex items-center justify-end">
          <div className="relative w-full h-full">
            {SPIRITUAL_PILLARS.map((pillar, idx) => {
              const isActive = idx === activeIndex;
              const isCardLoading = loadingPillarNum === pillar.num;

              return (
                <article
                  key={pillar.num}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  aria-hidden={!isActive}
                  aria-label={`${pillar.num} ${pillar.title}`}
                  onFocus={() => {
                    if (!isActive) scrollToPillar(idx);
                  }}
                  className={`absolute left-0 right-0 top-[20px] sm:top-[32px] h-[370px] sm:h-[395px] rounded-deck p-5 sm:p-8 flex flex-col justify-between overflow-hidden will-change-transform border border-primary/15 shadow-[0_20px_44px_-14px_rgba(111,78,55,0.12)] ${pillar.gradientClass}`}
                >
                  {isCardLoading && (
                    <span
                      aria-hidden="true"
                      className="pillar-rainbow-beam pointer-events-none absolute inset-0 z-20 rounded-deck"
                    />
                  )}
                  <svg
                    className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
                    viewBox="0 0 340 340"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx={idx % 2 === 0 ? 280 : 60}
                      cy={idx % 3 === 0 ? 180 : 120}
                      r="140"
                      stroke="#FFFFFF"
                      strokeWidth="1"
                    />
                    <circle
                      cx={idx % 2 === 0 ? 280 : 88}
                      cy={idx % 3 === 0 ? 180 : 145}
                      r="92"
                      stroke="#FFFFFF"
                      strokeWidth="1"
                    />
                  </svg>

                  <div className="relative z-10 flex items-start justify-between">
                    <span className="font-card text-[44px] sm:text-[72px] leading-none pillar-num tabular-nums select-none">
                      {pillar.num}
                    </span>
                    <span className="font-label text-label-xs uppercase text-on-surface border border-primary/40 bg-warm-off-white/80 rounded-full px-3 py-1 whitespace-nowrap">
                      {pillar.tag}
                    </span>
                  </div>

                  <div className="relative z-10 my-1">
                    <h4 className="font-display text-[24px] sm:text-[36px] leading-tight text-on-surface">
                      {pillar.title}
                    </h4>
                    <p className="mt-1.5 font-body text-[14px] sm:text-body-md leading-snug sm:leading-relaxed text-on-surface-muted max-w-[440px] text-pretty">
                      {pillar.description}
                    </p>
                  </div>

                  <div className="relative z-10 border-t border-primary/20 pt-3 flex items-center justify-between gap-2">
                    <span className="font-label text-[11px] uppercase text-on-surface-muted">
                      PILLAR · {pillar.num}
                    </span>
                    <a
                      href={pillar.href}
                      tabIndex={isActive ? 0 : -1}
                      aria-busy={isCardLoading || undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        if (pillar.href.startsWith("#")) {
                          scrollTo(pillar.href);
                          return;
                        }
                        if (loadingPillarNum) return;
                        setLoadingPillarNum(pillar.num);
                        navTimerRef.current = window.setTimeout(
                          () => {
                            router.push(pillar.href);
                            resetTimerRef.current = window.setTimeout(() => {
                              setLoadingPillarNum(null);
                            }, 650);
                          },
                          prefersReducedMotion ? 40 : 420
                        );
                      }}
                      className="min-h-[44px] inline-flex items-center gap-gutter-sm group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <span className="font-label text-label-xs uppercase text-on-surface">
                        {isCardLoading ? "Opening…" : "Explore"}
                      </span>
                      <span
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-primary text-on-primary flex items-center justify-center text-sm leading-none group-hover:bg-on-secondary transition-all shrink-0 ${
                          isCardLoading ? "scale-90" : ""
                        }`}
                      >
                        {isCardLoading ? (
                          <span
                            className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <span aria-hidden="true">↗</span>
                        )}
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
  );
}
