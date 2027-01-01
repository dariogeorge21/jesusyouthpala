"use client";

import { ContactDirectory } from "@/components/contact/ContactDirectory";
import { ContactFormPanel } from "@/components/contact/ContactFormPanel";
import { MaskHeading } from "@/components/motion/MaskHeading";
import { Reveal } from "@/components/motion/Reveal";
import { SectionIndex } from "@/components/motion/SectionIndex";
import type { ContactSettingsRecord } from "@/lib/cms/types";
import { MOTION_STAGGER } from "@/lib/motion/tokens";

export function ContactSection({
  contactSettings,
}: {
  contactSettings?: ContactSettingsRecord;
}) {
  return (
    <section id="contact" className="w-full editorial-bg overflow-x-clip">
      <div className="w-full px-5 md:px-12 lg:px-16 xl:px-20 py-[var(--spacing-section-py)]">
        {/* HEADER ROW */}
        <header>
          <div className="border-t border-primary/30 pt-gutter-md flex flex-wrap items-center justify-between gap-2">
            <SectionIndex
              target={7}
              label="CONTACT & SUPPORT"
              className="font-label text-label-sm uppercase text-on-surface-muted"
            />
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              WE’D LOVE TO HEAR FROM YOU
            </span>
          </div>

          <div className="mt-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-7">
              <MaskHeading className="font-display text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] text-on-surface text-balance">
                Get in touch, <em className="italic">we’re here for you.</em>
              </MaskHeading>
              <Reveal direction="up" delay={MOTION_STAGGER.default}>
                <p className="mt-gutter-md font-body text-[16px] md:text-body-sm leading-[1.6] text-on-surface-muted max-w-[460px] text-pretty">
                  Questions about joining, events or anything else? Reach our
                  team directly, or send us a message below.
                </p>
              </Reveal>
            </div>
          </div>
        </header>

        {/* TWO-COLUMN BODY */}
        <div className="mt-12 lg:mt-top-space grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-gutter-lg items-start">
          <ContactDirectory settings={contactSettings} />
          <ContactFormPanel />
        </div>
      </div>
    </section>
  );
}
