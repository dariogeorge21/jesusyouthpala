import Image from "next/image";
import { RECENT_EVENTS, UPCOMING_EVENTS } from "@/lib/landing-data";

export function EventsSection() {
  return (
    <section id="activities" className="w-full editorial-bg">
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-16 xl:px-page-margin py-16 lg:py-about-top">
        {/* 4. HEADER ROW */}
        <header>
          <div className="border-t border-primary/30 pt-gutter-md flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              05 — LIFE AT JESUS YOUTH PALA
            </span>
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              EVENTS &amp; ACTIVITIES
            </span>
          </div>

          <div className="mt-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-lg items-end">
            <div className="lg:col-span-7">
              <h2 className="font-display text-[36px] sm:text-display-md text-on-surface text-balance">
                Moments that <em className="italic">move us.</em>
              </h2>
              <p className="mt-gutter-md font-body text-body-sm text-on-surface-muted max-w-[420px] text-pretty">
                Retreats, conventions, outreach and celebrations: a glimpse of
                the life we share.
              </p>
            </div>

            <div className="lg:col-span-5 flex items-center lg:justify-end gap-gutter-md pb-1">
              <a
                href="#explore"
                className="inline-flex items-center gap-gutter-md group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 group-hover:border-primary transition-colors">
                  EXPLORE ALL ACTIVITIES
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

        {/* 5. ZONE A: COMING UP (Staggered Editorial Spread) */}
        <div className="mt-16 lg:mt-pillars-gap">
          <div className="flex items-center gap-gutter-md pb-gutter-lg">
            <span className="w-8 h-[1px] bg-primary" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase text-on-surface">
              COMING UP
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-gutter-lg items-start">
            {/* EVENT A (Columns 1-7): Lead Feature */}
            <article className="lg:col-span-7 photo-frame">
              <a
                href={UPCOMING_EVENTS[0].href}
                className="block overflow-hidden rounded-card"
              >
                <Image
                  src={UPCOMING_EVENTS[0].imageSrc}
                  alt={UPCOMING_EVENTS[0].imageAlt}
                  width={760}
                  height={540}
                  className="editorial-photo w-full h-[360px] sm:h-[460px] lg:h-[540px] object-cover rounded-card"
                />
              </a>

              <div className="mt-gutter-lg border-t border-primary/25 pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-lg">
                  <div className="flex items-baseline gap-gutter-sm shrink-0">
                    <span className="font-display text-[44px] sm:text-display-sm text-on-surface tabular-nums">
                      {UPCOMING_EVENTS[0].day}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-label text-label-sm uppercase text-on-surface">
                        {UPCOMING_EVENTS[0].month}
                      </span>
                      <span className="font-meta text-meta-sm text-on-surface-muted">
                        {UPCOMING_EVENTS[0].weekday}
                      </span>
                    </div>
                  </div>

                  <span
                    className="h-12 w-[1px] bg-primary/25 shrink-0"
                    aria-hidden="true"
                  />

                  <div className="flex flex-col">
                    <h3 className="font-headline text-headline-md text-on-surface">
                      {UPCOMING_EVENTS[0].title}
                    </h3>
                    <p className="mt-1 font-body text-body-xs text-on-surface-muted">
                      {UPCOMING_EVENTS[0].meta}
                    </p>
                  </div>
                </div>

                <a
                  href={UPCOMING_EVENTS[0].href}
                  className="shrink-0 font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors"
                >
                  {UPCOMING_EVENTS[0].actionLabel}
                </a>
              </div>
            </article>

            {/* EVENT B (Columns 8-12): Offset 96px lower on desktop */}
            <article className="lg:col-span-5 lg:mt-24 photo-frame">
              <a
                href={UPCOMING_EVENTS[1].href}
                className="block overflow-hidden rounded-card"
              >
                <Image
                  src={UPCOMING_EVENTS[1].imageSrc}
                  alt={UPCOMING_EVENTS[1].imageAlt}
                  width={540}
                  height={600}
                  className="editorial-photo w-full h-[380px] sm:h-[480px] lg:h-[600px] object-cover rounded-card"
                />
              </a>

              <div className="mt-gutter-lg border-t border-primary/25 pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <div className="flex items-baseline gap-gutter-xs shrink-0">
                    <span className="font-display text-[44px] sm:text-display-sm text-on-surface tabular-nums">
                      {UPCOMING_EVENTS[1].day}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-label text-label-sm uppercase text-on-surface">
                        {UPCOMING_EVENTS[1].month}
                      </span>
                      <span className="font-meta text-meta-sm text-on-surface-muted">
                        {UPCOMING_EVENTS[1].weekday}
                      </span>
                    </div>
                  </div>

                  <span
                    className="h-12 w-[1px] bg-primary/25 shrink-0"
                    aria-hidden="true"
                  />

                  <div className="flex flex-col min-w-0">
                    <h3 className="font-headline text-title-md text-on-surface">
                      {UPCOMING_EVENTS[1].title}
                    </h3>
                    <p className="mt-1 font-body text-body-xs text-on-surface-muted">
                      {UPCOMING_EVENTS[1].meta}
                    </p>
                  </div>
                </div>

                <a
                  href={UPCOMING_EVENTS[1].href}
                  className="shrink-0 font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors"
                >
                  {UPCOMING_EVENTS[1].actionLabel}
                </a>
              </div>
            </article>
          </div>
        </div>

        {/* 6. ZONE B: RECENTLY HELD */}
        <div className="mt-16 lg:mt-pillars-gap">
          <div className="flex items-center gap-gutter-md pb-gutter-lg">
            <span className="w-8 h-[1px] bg-primary" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase text-on-surface">
              RECENTLY HELD
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-gutter-lg items-start">
            {RECENT_EVENTS.map((event) => (
              <article key={event.id} className="md:col-span-6 photo-frame">
                <a
                  href={event.href}
                  className="block overflow-hidden rounded-card"
                >
                  <Image
                    src={event.imageSrc}
                    alt={event.imageAlt}
                    width={588}
                    height={340}
                    className="editorial-photo w-full h-[280px] sm:h-[340px] object-cover rounded-card"
                  />
                </a>

                <div className="mt-gutter-md border-t border-primary/25 pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-md">
                    <span className="font-label text-label-sm uppercase text-on-surface-muted tabular-nums shrink-0">
                      {event.month}
                    </span>
                    <span
                      className="h-8 w-[1px] bg-primary/25 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col">
                      <h3 className="font-title text-title-md text-on-surface">
                        {event.title}
                      </h3>
                      <span className="font-meta text-meta-sm text-on-surface-muted">
                        {event.meta}
                      </span>
                    </div>
                  </div>
                  <a
                    href={event.href}
                    className="shrink-0 font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors"
                  >
                    {event.actionLabel}
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
