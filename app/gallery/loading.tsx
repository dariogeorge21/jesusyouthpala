export default function GalleryLoading() {
  return (
    <div className="min-h-screen editorial-bg px-5 md:px-10 py-16">
      <div className="max-w-[1200px] mx-auto space-y-8">
        <div className="space-y-3">
          <div className="h-3 w-32 rounded-full cms-skeleton-shimmer" />
          <div className="h-12 w-64 sm:w-80 rounded-xl cms-skeleton-shimmer" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="h-64 rounded-2xl border border-primary/15 bg-soft-white/75 p-4 flex flex-col justify-end gap-3"
            >
              <div className="flex-1 rounded-xl cms-skeleton-shimmer" />
              <div className="h-4 w-2/3 rounded-full cms-skeleton-shimmer" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
