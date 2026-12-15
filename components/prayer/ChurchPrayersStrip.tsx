"use client";

import { useState } from "react";
import { CHURCH_PRAYERS } from "@/data/prayer/data";
import type { ChurchPrayer } from "@/data/prayer/types";

export function ChurchPrayersStrip() {
  const [activePrayer, setActivePrayer] = useState<ChurchPrayer | null>(null);

  return (
    <>
      <div
        id="prayers-of-the-church"
        className="mt-16 lg:mt-[112px] border-t border-primary/30 pt-gutter-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-lg">
          <h3 className="font-headline text-headline-md text-on-surface">
            Prayers of the Church
          </h3>

          <button
            type="button"
            onClick={() => setActivePrayer(CHURCH_PRAYERS[0])}
            className="inline-flex items-center gap-gutter-md group cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span className="font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 group-hover:border-primary transition-colors">
              EXPLORE PRAYERS
            </span>
            <span
              className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-base leading-none group-hover:bg-on-secondary transition-colors"
              aria-hidden="true"
            >
              ↗
            </span>
          </button>
        </div>

        <div className="mt-gutter-xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-primary/25">
          {CHURCH_PRAYERS.map((prayer, idx) => (
            <button
              key={prayer.num}
              type="button"
              onClick={() => setActivePrayer(prayer)}
              className={`lg:col-span-3 min-h-[44px] py-4 md:py-gutter-sm text-left group block cursor-pointer ${
                idx === 0
                  ? "md:pr-gutter-lg"
                  : idx === CHURCH_PRAYERS.length - 1
                  ? "md:pl-gutter-lg"
                  : "md:px-gutter-lg"
              }`}
            >
              <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                {prayer.num}
              </span>
              <h4 className="mt-gutter-sm font-title text-title-md text-on-surface flex items-center gap-gutter-xs group-hover:underline decoration-primary/40 underline-offset-4">
                <span>{prayer.title}</span>
                <span
                  className="text-body-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-hidden="true"
                >
                  ↗
                </span>
              </h4>
              <p className="mt-gutter-sm font-display italic text-meta-md text-on-surface-muted text-pretty">
                {prayer.excerpt}
              </p>
            </button>
          ))}
        </div>
      </div>

      {activePrayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="prayer-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-secondary/35 backdrop-blur-sm p-4"
          onClick={() => setActivePrayer(null)}
        >
          <div
            className="w-full max-w-lg rounded-deck bg-warm-off-white border border-primary/25 p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-primary/20 pb-4">
              <div>
                <span className="font-label text-label-xs uppercase text-on-surface-muted">
                  PRAYERS OF THE CHURCH · {activePrayer.num}
                </span>
                <h3
                  id="prayer-modal-title"
                  className="mt-1 font-display text-headline-lg text-on-surface"
                >
                  {activePrayer.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePrayer(null)}
                aria-label="Close prayer modal"
                className="w-9 h-9 rounded-full border border-primary/35 flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="mt-6 font-display italic text-body-lg text-on-surface">
              {activePrayer.excerpt}
            </p>
            <p className="mt-4 font-body text-body-sm text-on-surface-muted leading-relaxed">
              {activePrayer.fullText}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
