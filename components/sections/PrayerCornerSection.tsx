import { MaskHeading } from "@/components/motion/MaskHeading";
import { Reveal } from "@/components/motion/Reveal";
import { SectionIndex } from "@/components/motion/SectionIndex";
import { ChurchPrayersStrip } from "@/components/prayer/ChurchPrayersStrip";
import { HailMaryCounter } from "@/components/prayer/HailMaryCounter";
import { PrayerIntentionsPanel } from "@/components/prayer/PrayerIntentionsPanel";
import { MOTION_STAGGER } from "@/lib/motion/tokens";

export function PrayerCornerSection() {
  return (
    <section id="prayer-corner" className="w-full chapel-bg">
      <div className="w-full px-5 md:px-12 lg:px-16 xl:px-20 py-[var(--spacing-section-py)]">
        {/* HEADER ROW */}
        <header>
          <div className="border-t border-primary/30 pt-gutter-md flex flex-wrap items-center justify-between gap-2">
            <SectionIndex
              target={6}
              label="PRAYER CORNER"
              className="font-label text-label-sm uppercase text-on-surface-muted"
            />
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              A SPACE FOR PRAYER &amp; FELLOWSHIP
            </span>
          </div>

          <div className="mt-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-lg items-end">
            <div className="lg:col-span-7">
              <MaskHeading className="font-display text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] text-on-surface text-balance">
                Pray with us, <em className="italic">pray for one another.</em>
              </MaskHeading>
              <Reveal direction="up" delay={MOTION_STAGGER.default}>
                <p className="mt-gutter-md font-body text-[16px] md:text-body-sm leading-[1.6] text-on-surface-muted max-w-[480px] text-pretty">
                  Share an intention, hold others in prayer, count your Hail
                  Marys, and discover the prayers of the Church.
                </p>
              </Reveal>
            </div>

            <div className="lg:col-span-4 lg:col-start-9 flex items-center lg:justify-end gap-gutter-md pb-1">
              <a
                href="#prayers-of-the-church"
                className="inline-flex items-center gap-gutter-md group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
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
              </a>
            </div>
          </div>
        </header>

        {/* MAIN COMPOSITION */}
        <div className="mt-12 lg:mt-top-space grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-gutter-lg items-start">
          <HailMaryCounter />
          <PrayerIntentionsPanel />
        </div>

        {/* EXPLORE PRAYERS STRIP */}
        <ChurchPrayersStrip />
      </div>
    </section>
  );
}
