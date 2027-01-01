"use client";

import Link from "next/link";
import type { PrayerRecord } from "@/lib/cms/types";

export function ChurchPrayersStrip({
  prayers = [],
}: {
  prayers?: PrayerRecord[];
}) {
  const items: PrayerRecord[] = [...prayers]
    .sort((a, b) => a.display_order - b.display_order)
    .slice(0, 4);

  return (
    <div
      id="prayers-of-the-church"
      className="mt-16 lg:mt-[112px] border-t border-primary/30 pt-gutter-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-gutter-lg">
        <h3 className="font-headline text-headline-md text-on-surface">
          Prayers of the Church
        </h3>

        <Link
          href="/prayers"
          className="hidden md:inline-flex items-center gap-gutter-md group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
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
        </Link>
      </div>

      {items.length > 0 && (
        <div className="mt-gutter-xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-primary/25">
          {items.map((prayer, idx) => {
            const num = String(prayer.display_order).padStart(2, "0");
            return (
              <Link
                key={prayer.id}
                href={`/prayers?prayer=${encodeURIComponent(prayer.slug)}`}
                className={`lg:col-span-3 min-h-[44px] py-4 md:py-gutter-sm text-left group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-xs ${
                  idx === 0
                    ? "md:pr-gutter-lg"
                    : idx === items.length - 1
                      ? "md:pl-gutter-lg"
                      : "md:px-gutter-lg"
                }`}
              >
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                  {num}
                </span>
                <h4 className="mt-gutter-sm font-title text-title-md text-on-surface flex items-center gap-gutter-xs group-hover:underline decoration-primary/40 underline-offset-4">
                  <span>{prayer.prayer_name}</span>
                  <span
                    className="text-body-xs opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                    aria-hidden="true"
                  >
                    ↗
                  </span>
                </h4>
                <p className="mt-gutter-sm font-display italic text-meta-md text-on-surface-muted text-pretty">
                  {prayer.excerpt}
                </p>
              </Link>
            );
          })}
        </div>
      )}

      {/* Mobile CTA placed below all shown prayers */}
      <div className="mt-6 flex justify-start md:hidden">
        <Link
          href="/prayers"
          className="min-h-[44px] inline-flex items-center gap-gutter-md group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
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
        </Link>
      </div>
    </div>
  );
}
