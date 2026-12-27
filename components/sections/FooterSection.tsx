"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";
import {
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_STAGGER,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

const WORDMARK_ROW_1 = "JESUSYOUTH".split("");
const WORDMARK_ROW_2 = "PALA".split("");

export function FooterSection() {
  const footerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  const pathname = usePathname();
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();
  const { scrollTo } = useSmoothScroll();
  const isHome = pathname === "/";
  const [lettersVisible, setLettersVisible] = useState(true);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    const isInitiallyVisible = el.getBoundingClientRect().top < window.innerHeight * 0.94;
    if (!isInitiallyVisible && !prefersReducedMotion) {
      setLettersVisible(false);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setLettersVisible(true);
        }
      },
      { threshold: MOTION_VIEWPORT.threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || isTouchDevice) return;

    const stage = stageRef.current;
    const tilt = tiltRef.current;
    const sheen = sheenRef.current;
    if (!stage || !tilt || !sheen) return;

    const rect = stage.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    // Max 3 deg tilt toward cursor
    const rotY = Math.max(-3, Math.min(3, (relX - 0.5) * 6));
    const rotX = Math.max(-3, Math.min(3, (0.5 - relY) * 6));

    tilt.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    sheen.style.setProperty("--sheen-x", `${(relX * 100).toFixed(1)}%`);
    sheen.style.setProperty("--sheen-y", `${(relY * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    const tilt = tiltRef.current;
    const sheen = sheenRef.current;
    if (!tilt || !sheen) return;
    tilt.style.transform = "rotateX(1.5deg) rotateY(2deg)";
    sheen.style.setProperty("--sheen-x", "71%");
    sheen.style.setProperty("--sheen-y", "32%");
  };

  const scrollToTop = () => {
    scrollTo(0);
  };

  return (
    <footer
      ref={footerRef}
      id="site-footer"
      className="w-full min-h-[600px] lg:min-h-[820px] evening-bg flex flex-col justify-between pt-gutter-xl pb-[max(2.5rem,env(safe-area-inset-bottom))] overflow-hidden"
    >
      {/* 3. UTILITY BAND */}
      <div className="w-full px-5 md:px-12 lg:px-16 xl:px-20">
        <div className="border-t border-primary/30 pt-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-gutter-lg items-start">
          {/* LEFT (Columns 1-4): Identity */}
          <div className="md:col-span-4">
            <span className="font-title text-title-md text-on-surface block">
              Jesus Youth Pala
            </span>
            <p className="mt-gutter-sm font-body text-[16px] md:text-body-xs text-on-surface-muted max-w-[300px] text-pretty">
              A worldwide missionary movement, discovering the joy of Christ in
              the hearts of the youth.
            </p>
          </div>

          {/* CENTRE (Columns 5-9): Two-column grid on mobile, inline on md+ */}
          <nav aria-label="Footer navigation" className="md:col-span-5">
            <span className="font-label text-label-xs uppercase text-on-surface-muted block">
              NAVIGATE
            </span>
            <ul className="mt-gutter-sm grid grid-cols-2 gap-3 md:flex md:flex-wrap md:items-center md:gap-x-gutter-sm md:gap-y-gutter-xs font-label text-label-md uppercase text-on-surface">
              {[
                { label: "About", href: "#about" },
                { label: "Ministries", href: "#ministries" },
                { label: "Gatherings", href: "#gatherings" },
                { label: "Events", href: "#activities" },
                { label: "Prayer Corner", href: "#prayer-corner" },
                { label: "Materials", href: "#explore" },
                { label: "Gallery", href: "/gallery" },
                { label: "Contact", href: "#contact" },
              ].map((link, idx, arr) => (
                <li key={link.label} className="inline-flex items-center gap-gutter-sm">
                  {link.href.startsWith("/") ? (
                    <Link
                      href={link.href}
                      className="min-h-[44px] md:min-h-0 inline-flex items-center hover:border-b hover:border-primary pb-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={isHome ? link.href : `/${link.href}`}
                      className="min-h-[44px] md:min-h-0 inline-flex items-center hover:border-b hover:border-primary pb-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      {link.label}
                    </a>
                  )}
                  {idx < arr.length - 1 && (
                    <span aria-hidden="true" className="hidden md:inline text-on-surface-muted">
                      ·
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          {/* RIGHT (Columns 10-12): Text-only Social Links */}
          <div className="md:col-span-3 flex flex-col items-start md:pl-gutter-lg">
            <span className="font-label text-label-xs uppercase text-on-surface-muted block">
              FOLLOW
            </span>
            <ul className="mt-gutter-sm flex flex-col gap-1 md:gap-gutter-xs font-body text-[16px] md:text-body-xs text-on-surface">
              {[
                {
                  label: "Instagram",
                  href: "https://instagram.com/jesusyouthpala",
                },
                {
                  label: "YouTube",
                  href: "https://youtube.com/@jesusyouthpala",
                },
                {
                  label: "Facebook",
                  href: "https://facebook.com/jesusyouthpala",
                },
                {
                  label: "WhatsApp",
                  href: "https://chat.whatsapp.com/jesusyouthpala",
                },
              ].map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] md:min-h-0 group inline-flex items-center gap-gutter-xs hover:border-b hover:border-primary pb-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <span>{social.label}</span>
                    <span
                      className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    >
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 4. MONUMENTAL WORDMARK */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="wordmark-stage relative w-full px-5 md:px-12 lg:px-16 xl:px-20 mt-12 lg:mt-about-gap"
      >
        <div ref={tiltRef} className="wordmark-tilt relative select-none">
          <div
            ref={sheenRef}
            className="wordmark-sheen absolute -inset-4 z-20 rounded-deck"
          />

          {/* ROW 1: JESUSYOUTH */}
          <div
            className="wordmark-text w-full whitespace-nowrap overflow-hidden"
            aria-label="Jesus Youth Pala"
          >
            {WORDMARK_ROW_1.map((char, idx) => (
              <span
                key={`r1-${idx}`}
                className="inline-block overflow-hidden align-bottom"
              >
                <motion.span
                  className="inline-block"
                  initial={false}
                  animate={
                    lettersVisible
                      ? { y: "0%", opacity: 1 }
                      : { y: prefersReducedMotion ? "0%" : "100%", opacity: 0 }
                  }
                  transition={{
                    duration: prefersReducedMotion
                      ? MOTION_DURATIONS.reduced
                      : MOTION_DURATIONS.base,
                    delay:
                      prefersReducedMotion || !lettersVisible
                        ? 0
                        : idx * MOTION_STAGGER.letter,
                    ease: MOTION_EASINGS.reveal,
                  }}
                >
                  {char}
                </motion.span>
              </span>
            ))}
          </div>

          {/* ROW 2: PALA + GIANT SLANTED ARROW + COPYRIGHT */}
          <div className="flex flex-wrap items-end justify-between gap-gutter-lg mt-2">
            <div className="flex items-end gap-gutter-lg sm:gap-gutter-xl">
              <span className="wordmark-text overflow-hidden">
                {WORDMARK_ROW_2.map((char, idx) => (
                  <span
                    key={`r2-${idx}`}
                    className="inline-block overflow-hidden align-bottom"
                  >
                    <motion.span
                      className="inline-block"
                      initial={false}
                      animate={
                        lettersVisible
                          ? { y: "0%", opacity: 1 }
                          : { y: prefersReducedMotion ? "0%" : "100%", opacity: 0 }
                      }
                      transition={{
                        duration: prefersReducedMotion
                          ? MOTION_DURATIONS.reduced
                          : MOTION_DURATIONS.base,
                        delay:
                          prefersReducedMotion || !lettersVisible
                            ? 0
                            : (WORDMARK_ROW_1.length + idx) *
                              MOTION_STAGGER.letter,
                        ease: MOTION_EASINGS.reveal,
                      }}
                    >
                      {char}
                    </motion.span>
                  </span>
                ))}
              </span>

              {/* 5. SIGNATURE ARROW INTERACTION (Back to Top) */}
              <button
                type="button"
                onClick={scrollToTop}
                aria-label="Back to top"
                className="back-to-top-btn group relative flex flex-col items-center pb-2 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm"
              >
                <motion.svg
                  className="pointer-events-none absolute -top-4 -right-5 w-16 h-16"
                  viewBox="0 0 64 64"
                  fill="none"
                  aria-hidden="true"
                  animate={
                    prefersReducedMotion || !inView
                      ? { x: 0, y: 0, opacity: 0.1 }
                      : {
                          x: [0, 8, 0],
                          y: [0, -8, 0],
                          opacity: [0.07, 0.13, 0.07],
                        }
                  }
                  transition={
                    prefersReducedMotion || !inView
                      ? { duration: 0 }
                      : {
                          duration: MOTION_DURATIONS.ghostDrift,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }
                  }
                >
                  <path
                    d="M16 48L48 16M48 16H24M48 16V40"
                    stroke="#6F4E37"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
                <motion.svg
                  className="pointer-events-none absolute -top-9 -right-10 w-12 h-12"
                  viewBox="0 0 64 64"
                  fill="none"
                  aria-hidden="true"
                  animate={
                    prefersReducedMotion || !inView
                      ? { x: 0, y: 0, opacity: 0.1 }
                      : {
                          x: [0, 10, 0],
                          y: [0, -10, 0],
                          opacity: [0.05, 0.11, 0.05],
                        }
                  }
                  transition={
                    prefersReducedMotion || !inView
                      ? { duration: 0 }
                      : {
                          duration: MOTION_DURATIONS.ghostDrift,
                          delay: 1.5,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }
                  }
                >
                  <path
                    d="M16 48L48 16M48 16H24M48 16V40"
                    stroke="#6F4E37"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>

                <svg
                  className="giant-arrow-svg w-[72px] h-[72px] sm:w-[112px] sm:h-[112px] lg:w-[144px] lg:h-[144px] text-on-surface"
                  viewBox="0 0 160 160"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M28 132L128 32M128 32H46M128 32V114"
                    stroke="#6F4E37"
                    strokeWidth="22"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                  />
                </svg>

                <span className="mt-gutter-xs font-label text-label-xs uppercase text-on-surface-muted group-hover:text-on-surface transition-colors">
                  BACK TO TOP
                </span>
              </button>
            </div>

            {/* Right-aligned copyright on PALA's baseline on md+, stacked below wordmark on mobile */}
            <div className="w-full md:w-auto md:text-right pt-4 md:pt-0 pb-3 shrink-0 border-t border-primary/20 md:border-t-0">
              <p className="font-meta text-meta-sm text-on-surface-muted tabular-nums">
                © 2026 Jesus Youth Pala · All rights reserved
              </p>
              <p className="mt-gutter-xs font-meta text-meta-sm text-on-surface-muted">
                <a
                  href="#top"
                  className="inline-flex items-center min-h-[44px] md:min-h-0 hover:underline decoration-primary/50 underline-offset-4"
                >
                  Privacy
                </a>
                <span aria-hidden="true"> · </span>
                <a
                  href="#top"
                  className="inline-flex items-center min-h-[44px] md:min-h-0 hover:underline decoration-primary/50 underline-offset-4"
                >
                  Terms
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
