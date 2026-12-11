"use client";

import { useCallback, useRef } from "react";
import { HeroHeader } from "@/components/hero/HeroHeader";
import { HeroThreeCanvas } from "@/components/hero/HeroThreeCanvas";

export function HeroSection() {
  const frameRef = useRef<HTMLDivElement>(null);
  const typeRef = useRef<HTMLElement>(null);

  const handleParallaxMove = useCallback((nx: number, ny: number) => {
    if (typeRef.current) {
      typeRef.current.style.transform = `translate3d(${(nx * 6).toFixed(1)}px, ${(ny * 4).toFixed(1)}px, 0)`;
    }
  }, []);

  return (
    <div id="top" className="bg-warm-sand p-2 sm:p-4">
      <div
        ref={frameRef}
        id="hero-frame"
        className="relative w-full max-w-[1408px] min-h-[680px] lg:h-[868px] mx-auto rounded-deck overflow-hidden bg-warm-off-white flex flex-col justify-between"
      >
        <HeroThreeCanvas
          frameRef={frameRef}
          onParallaxMove={handleParallaxMove}
        />

        <HeroHeader />

        {/* Main Editorial Composition */}
        <main className="relative z-20 w-full px-6 sm:px-10 lg:px-16 flex-1 flex flex-col justify-center py-8 lg:py-0 lg:mt-12">
          <section
            ref={typeRef}
            id="parallax-type"
            aria-label="Jesus Youth Pala"
            className="relative w-full transition-transform duration-300 ease-out"
          >
            {/* Row 1: JESUS (left) and YOUTH (right) */}
            <div className="grid grid-cols-12 items-baseline">
              <div className="col-span-6 flex justify-start min-w-0">
                <h1 className="font-display text-[48px] sm:text-[84px] md:text-[116px] xl:text-display-lg leading-[0.85] tracking-[-1.5px] xl:tracking-[-3px] uppercase sculpted-letter select-none min-w-0">
                  JESUS
                </h1>
              </div>
              <div className="col-span-6 flex justify-end min-w-0">
                <span
                  aria-hidden="true"
                  className="font-display text-[48px] sm:text-[84px] md:text-[116px] xl:text-display-lg leading-[0.85] tracking-[-1.5px] xl:tracking-[-3px] uppercase sculpted-letter select-none min-w-0"
                >
                  YOUTH
                </span>
              </div>
            </div>

            {/* Row 2: PALA centered beneath */}
            <div className="relative w-full -mt-2 sm:-mt-4 lg:-mt-7 flex items-center justify-center">
              <span
                aria-hidden="true"
                className="font-display text-[64px] sm:text-[112px] md:text-[148px] xl:text-display-xl leading-[0.85] tracking-[-2px] xl:tracking-[-4px] uppercase sculpted-letter select-none"
              >
                PALA
              </span>
            </div>

            {/* Flanking Details */}
            <div className="mt-8 lg:mt-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5 lg:col-span-4">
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
                <p className="mt-3.5 font-body text-body-sm leading-relaxed text-on-surface max-w-[280px] text-pretty">
                  A worldwide missionary movement, discovering the joy of Christ
                  in the hearts of the youth.
                </p>
              </div>

              <div className="md:col-span-5 md:col-start-8 lg:col-span-4 lg:col-start-9 flex md:justify-end">
                <p className="font-display italic text-title-md leading-snug text-on-surface md:text-right">
                  Friendships{" "}
                  <span className="text-on-surface-muted not-italic">·</span>
                  <br className="hidden md:inline" /> Spirituality{" "}
                  <span className="text-on-surface-muted not-italic">·</span>
                  <br className="hidden md:inline" /> Community
                </p>
              </div>
            </div>
          </section>
        </main>

        {/* Bottom Scroll Cue */}
        <footer className="relative z-30 w-full flex flex-col items-center pb-6 lg:pb-8">
          <a
            href="#about"
            className="flex flex-col items-center gap-gutter-xs group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-xs"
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
