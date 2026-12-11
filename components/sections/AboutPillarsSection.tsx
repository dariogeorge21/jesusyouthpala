import { SPIRITUAL_PILLARS } from "@/lib/landing-data";

export function AboutPillarsSection() {
  return (
    <section id="about" className="w-full editorial-bg">
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-16 xl:px-page-margin py-16 lg:py-about-top">
        {/* 3. SECTION HEADER ROW */}
        <header className="w-full border-t border-primary/30 pt-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              02 — ABOUT JESUS YOUTH
            </span>
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              AN INTERNATIONAL CATHOLIC MOVEMENT
            </span>
          </div>
        </header>

        {/* 4. EDITORIAL ABOUT BLOCK (Asymmetric 12-column grid) */}
        <div className="mt-10 lg:mt-about-gap grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-md items-start">
          {/* LEFT: Columns 1-7 */}
          <div className="lg:col-span-7 lg:pr-gutter-lg">
            <h2 className="font-display text-[32px] sm:text-[42px] lg:text-display-md text-on-surface text-balance">
              Jesus Youth is an international Catholic movement that challenges
              young people to live a{" "}
              <em className="italic">meaningful, creative, and fulfilling</em>{" "}
              life.
            </h2>

            {/* Quiet fact strip */}
            <div className="mt-10 lg:mt-section-gap inline-flex items-stretch divide-x divide-primary/30">
              <div className="pr-gutter-lg sm:pr-gutter-xl flex flex-col justify-between">
                <span className="font-display text-[44px] sm:text-display-sm text-on-surface tabular-nums">
                  40+
                </span>
                <span className="mt-gutter-sm font-label text-label-sm uppercase text-on-surface-muted">
                  COUNTRIES WORLDWIDE
                </span>
              </div>
              <div className="pl-gutter-lg sm:pl-gutter-xl flex flex-col justify-between">
                <span className="font-label text-label-md uppercase text-on-surface pt-gutter-sm">
                  ✝ HOLY SEE
                </span>
                <span className="mt-gutter-sm font-label text-label-sm uppercase text-on-surface-muted">
                  OFFICIALLY APPROVED
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Columns 9-12 */}
          <div className="lg:col-span-4 lg:col-start-9 lg:pt-14 flex flex-col gap-5">
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              This journey begins with a personal and loving encounter with
              Jesus Christ, and continues through joyful spirituality and
              fellowship within a community of like-minded friends.
            </p>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              Every member is called to live out their faith daily by sharing
              the Good News in today&apos;s diverse environments and carrying
              forward the mission of the Church to the peripheries of the world.
            </p>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              Approved by the Holy See, Jesus Youth is currently present in over
              40 countries worldwide.
            </p>
          </div>
        </div>

        {/* 5. SUBSECTION HEADER: THE SIX SPIRITUAL PILLARS */}
        <div className="mt-16 lg:mt-pillars-gap">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-primary/30 pb-gutter-md">
            <h3 className="font-headline text-headline-lg text-on-surface">
              The Six Spiritual Pillars
            </h3>
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              06 PILLARS · ONE WAY OF LIFE
            </span>
          </div>

          {/* 6. PILLAR CARDS */}
          <div className="mt-gutter-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-gutter-md">
            {SPIRITUAL_PILLARS.map((pillar, idx) => (
              <a
                key={pillar.num}
                href={pillar.href}
                title={pillar.description}
                className={`pillar-card ${pillar.gradientClass} relative h-[280px] sm:h-[320px] rounded-card p-gutter-md flex flex-col justify-between overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary`}
              >
                <svg
                  className="pillar-rings pointer-events-none absolute inset-0 w-full h-full opacity-30"
                  viewBox="0 0 186 320"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx={idx % 2 === 0 ? 150 : 24}
                    cy={idx % 3 === 0 ? 180 : 140}
                    r="84"
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                  <circle
                    cx={idx % 2 === 0 ? 150 : 52}
                    cy={idx % 3 === 0 ? 180 : 165}
                    r="56"
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                </svg>

                <div className="relative z-10 flex flex-col items-start">
                  <span className="self-end font-label text-label-xs uppercase text-on-surface border border-primary/40 bg-warm-off-white/70 rounded-full px-2 py-0.5 whitespace-nowrap">
                    {pillar.tag}
                  </span>
                  <span className="mt-gutter-xs font-card text-[68px] sm:text-card-num pillar-num tabular-nums select-none">
                    {pillar.num}
                  </span>
                </div>

                <div className="relative z-10 flex items-end justify-between gap-gutter-xs">
                  <span className="font-title text-body-lg xl:text-title-md text-on-surface min-w-0">
                    {pillar.title}
                  </span>
                  <span className="pillar-arrow-btn shrink-0 w-9 h-9 rounded-full border border-primary flex items-center justify-center text-on-surface">
                    <span
                      className="pillar-arrow-glyph inline-block text-sm leading-none"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
