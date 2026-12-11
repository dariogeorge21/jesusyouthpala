import { ContactDirectory } from "@/components/contact/ContactDirectory";
import { ContactFormPanel } from "@/components/contact/ContactFormPanel";

export function ContactSection() {
  return (
    <section id="contact" className="w-full editorial-bg">
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-16 xl:px-page-margin py-16 lg:py-about-top">
        {/* HEADER ROW */}
        <header>
          <div className="border-t border-primary/30 pt-gutter-md flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              07 — CONTACT &amp; SUPPORT
            </span>
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              WE’D LOVE TO HEAR FROM YOU
            </span>
          </div>

          <div className="mt-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-7">
              <h2 className="font-display text-[36px] sm:text-display-md text-on-surface text-balance">
                Get in touch, <em className="italic">we’re here for you.</em>
              </h2>
              <p className="mt-gutter-md font-body text-body-sm text-on-surface-muted max-w-[460px] text-pretty">
                Questions about joining, events or anything else? Reach our team
                directly, or send us a message below.
              </p>
            </div>
          </div>
        </header>

        {/* TWO-COLUMN BODY */}
        <div className="mt-12 lg:mt-top-space grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-gutter-lg items-start">
          <ContactDirectory />
          <ContactFormPanel />
        </div>
      </div>
    </section>
  );
}
