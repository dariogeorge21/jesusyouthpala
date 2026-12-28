import { CmsListSkeleton } from "@/components/admin/CmsUiPrimitives";

export default function TeamDetailLoading() {
  return (
    <div className="min-h-screen editorial-bg px-5 md:px-10 py-16">
      <div className="max-w-[1200px] mx-auto space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="h-3 w-28 rounded-full cms-skeleton-shimmer" />
            <div className="h-14 w-3/4 rounded-xl cms-skeleton-shimmer" />
            <div className="h-4 w-full rounded-full cms-skeleton-shimmer" />
            <div className="h-4 w-4/5 rounded-full cms-skeleton-shimmer" />
          </div>
          <div className="lg:col-span-6 h-80 rounded-deck cms-skeleton-shimmer" />
        </div>
        <CmsListSkeleton rows={4} showHeader />
      </div>
    </div>
  );
}
