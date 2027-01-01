export default function PrayersLoading() {
  return (
    <div
      className="min-h-screen gallery-page-bg px-5 md:px-12 lg:pl-28 xl:pl-20 lg:pr-12 pt-28 pb-24"
      aria-busy="true"
      aria-label="Loading prayers"
    >
      {/* Centered floating cut sidebar skeleton */}
      <div
        aria-hidden="true"
        className="hidden lg:flex fixed left-4 xl:left-7 top-1/2 -translate-y-1/2 w-[44px] h-[220px] rounded-[26px] border border-primary/15 bg-soft-white/55 flex-col items-center justify-center gap-3"
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="w-4 h-1 rounded-full cms-skeleton-shimmer" />
        ))}
      </div>

      <div className="w-full max-w-[1040px] mx-auto space-y-10">
        <div className="space-y-4 border-b border-primary/20 pb-10">
          <div className="h-3.5 w-44 rounded-full cms-skeleton-shimmer" />
          <div className="h-14 w-2/3 max-w-md rounded-2xl cms-skeleton-shimmer" />
          <div className="h-4 w-full max-w-lg rounded-full cms-skeleton-shimmer" />
          <div className="pt-4 flex gap-6">
            <div className="h-7 w-28 rounded-full cms-skeleton-shimmer" />
            <div className="h-7 w-28 rounded-full cms-skeleton-shimmer" />
          </div>
        </div>

        <div className="space-y-8">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-deck border border-primary/15 bg-soft-white/65 p-6 sm:p-8 lg:p-10 space-y-5"
            >
              <div className="flex items-start justify-between gap-4 border-b border-primary/10 pb-5">
                <div className="space-y-3 flex-1">
                  <div className="h-3 w-32 rounded-full cms-skeleton-shimmer" />
                  <div className="h-8 w-3/5 rounded-xl cms-skeleton-shimmer" />
                  <div className="h-4 w-4/5 rounded-full cms-skeleton-shimmer" />
                </div>
                <div className="w-11 h-11 rounded-2xl cms-skeleton-shimmer shrink-0" />
              </div>
              <div className="space-y-2.5">
                <div className="h-4 w-full rounded-full cms-skeleton-shimmer" />
                <div className="h-4 w-11/12 rounded-full cms-skeleton-shimmer" />
                <div className="h-4 w-4/5 rounded-full cms-skeleton-shimmer" />
              </div>
              <div className="pt-4 border-t border-primary/10 flex gap-2">
                <div className="h-9 w-24 rounded-xl cms-skeleton-shimmer" />
                <div className="h-9 w-20 rounded-xl cms-skeleton-shimmer" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
