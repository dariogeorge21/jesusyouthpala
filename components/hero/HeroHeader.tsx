"use client";

import { useState } from "react";
import { InstagramIcon } from "@/components/ui/Icons";
import { HERO_NAV_ITEMS } from "@/lib/landing-data";

export function HeroHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      {/* SIGNATURE INSTAGRAM CORNER */}
      <div className="ig-corner-wrap hidden sm:block absolute top-0 right-0 z-40">
        <svg
          className="ig-notch-svg pointer-events-none block"
          width="136"
          height="92"
          viewBox="0 0 136 92"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M16 0 H136 V92 C136 83.163 128.837 76 120 76 H80 C71.163 76 64 68.837 64 60 V56 C64 47.163 56.837 40 48 40 H32 C23.163 40 16 32.837 16 24 V16 C16 7.163 8.837 0 0 0 H16Z"
            fill="#EDE3D8"
          />
        </svg>

        <a
          href="https://instagram.com/jesusyouthpala"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Jesus Youth Pala on Instagram"
          className="ig-corner-link absolute top-[12px] right-[12px] h-[52px] w-[52px] rounded-2xl flex items-center justify-end px-4 gap-gutter-sm overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <span className="ig-corner-label font-label text-label-sm text-on-surface whitespace-nowrap">
            Instagram ↗
          </span>
          <InstagramIcon className="shrink-0 text-on-surface" />
        </a>
      </div>

      {/* TOP NAVIGATION RAIL */}
      <header className="relative z-30 w-full px-6 sm:px-10 lg:px-16 xl:px-20 pt-7 lg:pt-10 sm:pr-[168px] flex items-center justify-between gap-gutter-lg">
        <a
          href="#top"
          className="inline-flex items-center gap-gutter-sm shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-xs"
        >
          <span className="w-7 h-7 rounded-full border border-primary flex items-center justify-center font-display text-label-sm text-on-surface leading-none">
            JY
          </span>
          <span className="font-label text-label-xs uppercase text-on-surface">
            JESUS YOUTH PALA
          </span>
        </a>

        <nav aria-label="Primary Navigation" className="hidden lg:block mx-auto">
          <ul className="flex items-center gap-6 xl:gap-10">
            {HERO_NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="nav-anchor relative inline-flex items-baseline pb-1.5 font-label text-label-sm uppercase text-on-surface hover:text-on-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary whitespace-nowrap"
                >
                  <span>
                    {item.label}
                    <sup className="ml-0.5 text-[9px] text-on-surface-muted font-normal">
                      {item.index}
                    </sup>
                  </span>
                  <span
                    className="nav-zebra-bar zebra-mini absolute left-0 right-0 bottom-0 h-1"
                    aria-hidden="true"
                  />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="lg:hidden inline-flex items-center gap-2 border border-primary/40 rounded-xs px-3 py-1.5 font-label text-label-xs uppercase text-on-surface cursor-pointer"
        >
          <span>{mobileMenuOpen ? "Close" : "Menu"}</span>
        </button>
      </header>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden relative z-40 mx-6 mt-2 rounded-card bg-warm-off-white/95 backdrop-blur-md border border-primary/20 p-5 shadow-lg">
          <ul className="flex flex-col gap-3">
            {HERO_NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between py-1 font-label text-label-sm uppercase text-on-surface border-b border-primary/15"
                >
                  <span>{item.label}</span>
                  <span className="text-on-surface-muted tabular-nums">
                    {item.index}
                  </span>
                </a>
              </li>
            ))}
            <li className="pt-1">
              <a
                href="https://instagram.com/jesusyouthpala"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-label text-label-sm uppercase text-on-surface"
              >
                <span>Instagram ↗</span>
              </a>
            </li>
          </ul>
        </div>
      )}
    </>
  );
}
