"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";
import { InstagramIcon } from "@/components/ui/Icons";
import { HERO_NAV_ITEMS } from "@/data/navigation/data";
import {
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_SPRINGS,
  MOTION_STAGGER,
} from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

export function HeroHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeHref, setActiveHref] = useState<string>("");
  const [hoveredNavIdx, setHoveredNavIdx] = useState<number | null>(null);
  const [loadingHref, setLoadingHref] = useState<string | null>(null);
  const [igExpanded, setIgExpanded] = useState(false);
  const [mobileIgHold, setMobileIgHold] = useState(false);
  const loadingTimerRef = useRef<number | null>(null);

  const overlayRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  const pathname = usePathname();
  const { scrollTo } = useSmoothScroll();
  const { prefersReducedMotion } = useMotionPrefs();
  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 80);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const ids = HERO_NAV_ITEMS.map((item) => item.href.replace("#", ""));
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveHref(`#${entry.target.id}`);
          }
        }
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Lock body scroll, trap focus, and handle Escape when mobile overlay is open
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        menuBtnRef.current?.focus();
        return;
      }

      if (e.key === "Tab" && overlayRef.current) {
        const focusables = overlayRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setLoadingHref(null);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (loadingTimerRef.current !== null) {
        window.clearTimeout(loadingTimerRef.current);
      }
    };
  }, [pathname]);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    setMobileMenuOpen(false);
    if (href !== "#top") {
      setLoadingHref(href);
      if (loadingTimerRef.current !== null) {
        window.clearTimeout(loadingTimerRef.current);
      }
      loadingTimerRef.current = window.setTimeout(() => {
        loadingTimerRef.current = null;
        setLoadingHref(null);
      }, 650);
    }
    if (isHome && href.startsWith("#")) {
      e.preventDefault();
      scrollTo(href);
    }
  };

  const resolveHref = (href: string) => {
    if (isHome) return href;
    if (href === "#top") return "/";
    return `/${href}`;
  };

  const igTransition = prefersReducedMotion
    ? { duration: MOTION_DURATIONS.reduced }
    : MOTION_SPRINGS.igCorner;

  return (
    <>
      {/* MOBILE TOP-LEFT LOGO CORNER (< md): single cut + jyLogo.png */}
      <div className="md:hidden absolute top-0 left-0 z-40">
        <svg
          className="pointer-events-none block"
          width="64"
          height="58"
          viewBox="0 0 64 58"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M64 0 H0 V58 C0 51.373 5.373 46 12 46 H38 C46.837 46 54 38.837 54 30 V10 C54 4.477 58.477 0 64 0 Z"
            fill="#EDE3D8"
          />
        </svg>
        <a
          href={resolveHref("#top")}
          onClick={(e) => handleNavClick(e, "#top")}
          aria-label="Jesus Youth Pala Home"
          className="ig-corner-link absolute top-[6px] left-[6px] w-[44px] h-[44px] rounded-xl flex items-center justify-center overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Image
            src="/jyLogo.png"
            alt="Jesus Youth Logo"
            width={32}
            height={32}
            priority
            className="w-8 h-8 object-contain rounded-full"
          />
        </a>
      </div>

      {/* DESKTOP TOP-LEFT LOGO CORNER (md+): single cut + jyLogo.png */}
      <motion.div
        className="hidden md:block absolute top-0 left-0 z-40"
        initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: prefersReducedMotion
            ? MOTION_DURATIONS.reduced
            : MOTION_DURATIONS.base,
          delay: prefersReducedMotion ? 0 : MOTION_STAGGER.default,
          ease: MOTION_EASINGS.reveal,
        }}
      >
        <svg
          className="pointer-events-none block"
          width="92"
          height="84"
          viewBox="0 0 92 84"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M92 0 H0 V84 C0 75.163 7.163 68 16 68 H52 C65.255 68 76 57.255 76 44 V16 C76 7.163 83.163 0 92 0 Z"
            fill="#EDE3D8"
          />
        </svg>
        <a
          href={resolveHref("#top")}
          onClick={(e) => handleNavClick(e, "#top")}
          aria-label="Jesus Youth Pala Home"
          className="ig-corner-link absolute top-[10px] left-[10px] w-[52px] h-[52px] rounded-2xl flex items-center justify-center overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <Image
            src="/jyLogo.png"
            alt="Jesus Youth Logo"
            width={38}
            height={38}
            priority
            className="w-[38px] h-[38px] object-contain rounded-full"
          />
        </a>
      </motion.div>

      {/* MOBILE INSTAGRAM CORNER (< md): single cut + 44px rounded-square, tap-hold expands label */}
      <div
        className="md:hidden absolute top-0 right-0 z-40"
        onTouchStart={() => setMobileIgHold(true)}
        onTouchEnd={() => setMobileIgHold(false)}
        onTouchCancel={() => setMobileIgHold(false)}
      >
        <svg
          className="pointer-events-none block origin-top-right"
          width="64"
          height="58"
          viewBox="0 0 64 58"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M0 0 H64 V58 C64 51.373 58.627 46 52 46 H26 C17.163 46 10 38.837 10 30 V10 C10 4.477 5.523 0 0 0 Z"
            fill="#EDE3D8"
          />
        </svg>
        <motion.a
          href="https://instagram.com/jesusyouthpala"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Jesus Youth Pala on Instagram"
          animate={{ width: mobileIgHold ? 138 : 44 }}
          transition={igTransition}
          className="ig-corner-link absolute top-[6px] right-[6px] h-[44px] rounded-xl flex items-center justify-end px-3 gap-2 overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <motion.span
            className="font-label text-label-xs text-on-surface whitespace-nowrap"
            animate={{
              opacity: mobileIgHold ? 1 : 0,
              x: mobileIgHold ? 0 : 6,
            }}
            transition={igTransition}
          >
            Instagram ↗
          </motion.span>
          <InstagramIcon className="shrink-0 text-on-surface w-[18px] h-[18px]" />
        </motion.a>
      </div>

      {/* DESKTOP SIGNATURE INSTAGRAM CORNER (md+): single cut */}
      <motion.div
        className="ig-corner-wrap hidden md:block absolute top-0 right-0 z-40"
        initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: prefersReducedMotion
            ? MOTION_DURATIONS.reduced
            : MOTION_DURATIONS.base,
          delay: prefersReducedMotion ? 0 : MOTION_STAGGER.default * 2,
          ease: MOTION_EASINGS.reveal,
        }}
        onHoverStart={() => setIgExpanded(true)}
        onHoverEnd={() => setIgExpanded(false)}
        onTouchStart={() => setIgExpanded(true)}
        onTouchEnd={() => setIgExpanded(false)}
        onTouchCancel={() => setIgExpanded(false)}
      >
        <motion.svg
          className="pointer-events-none block origin-top-right"
          width="96"
          height="84"
          viewBox="0 0 96 84"
          fill="none"
          aria-hidden="true"
          animate={{ scaleX: igExpanded ? 1.85 : 1 }}
          transition={igTransition}
        >
          <path
            d="M0 0 H96 V84 C96 75.163 88.837 68 80 68 H44 C30.745 68 20 57.255 20 44 V16 C20 7.163 12.837 0 4 0 H0 Z"
            fill="#EDE3D8"
          />
        </motion.svg>

        <motion.a
          href="https://instagram.com/jesusyouthpala"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Jesus Youth Pala on Instagram"
          animate={{ width: igExpanded ? 152 : 52 }}
          transition={igTransition}
          className="ig-corner-link absolute top-[10px] right-[10px] h-[52px] rounded-2xl flex items-center justify-end px-4 gap-gutter-sm overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <motion.span
            className="font-label text-label-sm text-on-surface whitespace-nowrap"
            animate={{
              opacity: igExpanded ? 1 : 0,
              x: igExpanded ? 0 : 6,
            }}
            transition={igTransition}
          >
            Instagram ↗
          </motion.span>
          <InstagramIcon className="shrink-0 text-on-surface" />
        </motion.a>
      </motion.div>

      {/* TOP NAVIGATION RAIL */}
      <motion.header
        initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: prefersReducedMotion
            ? MOTION_DURATIONS.reduced
            : MOTION_DURATIONS.base,
          delay: prefersReducedMotion ? 0 : MOTION_STAGGER.default,
          ease: MOTION_EASINGS.reveal,
        }}
        className={`relative z-30 w-full h-14 md:h-auto pl-[76px] pr-16 md:pl-[112px] md:pr-[124px] lg:pl-[124px] lg:pr-[128px] flex items-center justify-between gap-gutter-lg transition-[padding,border-color] duration-300 ${
          scrolled
            ? "md:pt-6 md:pb-3 border-b border-primary/20"
            : "md:pt-8 border-b border-transparent"
        }`}
      >
        <a
          href={resolveHref("#top")}
          onClick={(e) => handleNavClick(e, "#top")}
          className="inline-flex items-center gap-gutter-sm shrink-0 min-h-[44px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-xs"
        >
          <span className="font-label text-label-xs uppercase text-on-surface">
            JESUS YOUTH PALA
          </span>
        </a>

        <nav
          aria-label="Primary Navigation"
          className="hidden lg:block mx-auto"
          onMouseLeave={() => setHoveredNavIdx(null)}
        >
          <ul className="flex items-center gap-4 xl:gap-8">
            {HERO_NAV_ITEMS.map((item, idx) => {
              const isActive = isHome
                ? activeHref === item.href
                : (pathname === "/calendar" && item.href === "#gatherings") ||
                  (pathname.startsWith("/teams") && item.href === "#ministries");
              const isHovered = hoveredNavIdx === idx;
              const isLoading = loadingHref === item.href;
              const isFocusedOrSelected = isHovered || isLoading;

              // macOS Dock / Fisheye Magnification + Neighbor Repulsion
              let targetScale = 1;
              let targetX = 0;
              let targetY = 0;
              if (!prefersReducedMotion && hoveredNavIdx !== null) {
                const dist = Math.abs(idx - hoveredNavIdx);
                if (dist === 0) {
                  targetScale = 1.16;
                  targetY = -3;
                } else if (dist === 1) {
                  targetScale = 1.04;
                  targetX = idx < hoveredNavIdx ? -12 : 12;
                  targetY = -0.5;
                } else {
                  targetScale = 0.99;
                  targetX = idx < hoveredNavIdx ? -6 : 6;
                }
              }

              return (
                <motion.li
                  key={item.href}
                  className="relative"
                  animate={{
                    scale: targetScale,
                    x: targetX,
                    y: targetY,
                  }}
                  transition={
                    prefersReducedMotion
                      ? { duration: MOTION_DURATIONS.reduced }
                      : { type: "spring", stiffness: 380, damping: 24, mass: 0.7 }
                  }
                  style={{ zIndex: isHovered ? 20 : 1 }}
                >
                  <a
                    href={resolveHref(item.href)}
                    onClick={(e) => handleNavClick(e, item.href)}
                    onMouseEnter={() => setHoveredNavIdx(idx)}
                    onFocus={() => setHoveredNavIdx(idx)}
                    onBlur={() => setHoveredNavIdx(null)}
                    aria-current={isActive && !isHome ? "page" : undefined}
                    aria-busy={isLoading || undefined}
                    className={`relative inline-flex items-baseline px-3 py-1.5 rounded-lg font-label text-label-sm uppercase transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary whitespace-nowrap ${
                      isFocusedOrSelected
                        ? "text-on-secondary"
                        : "text-on-surface"
                    }`}
                  >
                    {/* Exponential Border Line Draw / Rectangular Border Loading Spinner */}
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                    >
                      <motion.rect
                        x="0.75"
                        y="0.75"
                        width="calc(100% - 1.5px)"
                        height="calc(100% - 1.5px)"
                        rx="8"
                        ry="8"
                        fill="none"
                        stroke="#6F4E37"
                        strokeWidth={isLoading ? "1.6" : "1.25"}
                        pathLength={100}
                        initial={false}
                        animate={
                          isLoading
                            ? { opacity: 0.9 }
                            : {
                                pathLength: isHovered ? 1 : 0,
                                opacity: isHovered ? 0.85 : 0,
                              }
                        }
                        transition={{
                          duration: prefersReducedMotion ? 0.12 : 0.42,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={
                          isLoading && !prefersReducedMotion
                            ? "nav-border-spinner"
                            : ""
                        }
                      />
                    </svg>

                    <span className="relative z-10">
                      {item.label}
                      <sup className="ml-0.5 text-[9px] text-on-surface-muted font-normal">
                        {item.index}
                      </sup>
                    </span>
                  </a>
                  {isActive && (
                    <motion.span
                      layoutId="active-nav-dot"
                      transition={
                        prefersReducedMotion
                          ? { duration: MOTION_DURATIONS.reduced }
                          : MOTION_SPRINGS.navDot
                      }
                      className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary"
                      aria-hidden="true"
                    />
                  )}
                </motion.li>
              );
            })}
          </ul>
        </nav>

        {/* Desktop subtle CMS Login link in header only */}
        <Link
          href="/login"
          className="hidden lg:inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full border border-primary/25 bg-warm-off-white/70 font-label text-label-xs uppercase text-on-surface hover:bg-primary hover:text-on-primary transition-colors shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span>Login</span>
        </Link>

        {/* Mobile hairline-framed menu button (44px target, two-line hairline icon) */}
        <button
          ref={menuBtnRef}
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-overlay"
          aria-label="Open navigation menu"
          className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-2 border border-primary/40 rounded-xs px-3 font-label text-label-xs uppercase text-on-surface active:bg-warm-sand/60 cursor-pointer"
        >
          <span className="flex flex-col gap-[5px]" aria-hidden="true">
            <span className="block w-4 h-[1px] bg-primary" />
            <span className="block w-4 h-[1px] bg-primary" />
          </span>
          <span className="sr-only sm:not-sr-only">Menu</span>
        </button>
      </motion.header>

      {/* FULL-SCREEN WARM IVORY MOBILE OVERLAY */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-overlay"
            ref={overlayRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0 : MOTION_DURATIONS.fast,
              ease: MOTION_EASINGS.reveal,
            }}
            className="fixed inset-0 z-50 bg-warm-off-white flex flex-col justify-between px-5 py-6 overflow-y-auto"
            style={{
              paddingTop: "max(1.25rem, env(safe-area-inset-top))",
              paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
            }}
          >
            {/* Overlay Top Bar */}
            <div className="flex items-center justify-between border-b border-primary/25 pb-4">
              <span className="font-label text-label-xs uppercase text-on-surface-muted">
                JESUS YOUTH PALA · MENU
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  menuBtnRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="min-w-[44px] min-h-[44px] inline-flex items-center gap-2 border border-primary/40 rounded-xs px-3 font-label text-label-xs uppercase text-on-surface active:bg-warm-sand/60 cursor-pointer"
              >
                <span aria-hidden="true" className="text-base leading-none">
                  ×
                </span>
                <span>CLOSE</span>
              </button>
            </div>

            {/* Overlay Links: Fraunces 32-36px with 40ms stagger */}
            <nav aria-label="Mobile Navigation Links" className="my-auto py-8">
              <ul className="flex flex-col divide-y divide-primary/20 border-t border-b border-primary/20">
                {HERO_NAV_ITEMS.map((item, idx) => (
                  <motion.li
                    key={item.href}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, y: 12 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: prefersReducedMotion
                        ? 0
                        : MOTION_DURATIONS.fast,
                      delay: prefersReducedMotion ? 0 : idx * 0.04,
                      ease: MOTION_EASINGS.reveal,
                    }}
                  >
                    <a
                      href={resolveHref(item.href)}
                      onClick={(e) => handleNavClick(e, item.href)}
                      className="min-h-[56px] py-3 flex items-baseline justify-between gap-4 font-display text-[32px] sm:text-[36px] leading-[1.15] text-on-surface active:text-on-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <span>{item.label}</span>
                      <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                        {item.index}
                      </span>
                    </a>
                  </motion.li>
                ))}
              </ul>
            </nav>

            {/* Overlay Footer */}
            <div className="border-t border-primary/25 pt-4 flex items-center justify-between gap-4">
              <a
                href="https://instagram.com/jesusyouthpala"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 font-label text-label-sm uppercase text-on-surface"
              >
                <span>Instagram</span>
                <span aria-hidden="true">↗</span>
              </a>
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full border border-primary/30 font-label text-label-xs uppercase text-on-surface"
              >
                <span>Login</span>
                <span aria-hidden="true">↗</span>
              </Link>
              <span className="font-meta text-meta-sm text-on-surface-muted">
                Pala, Kottayam, Kerala
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
