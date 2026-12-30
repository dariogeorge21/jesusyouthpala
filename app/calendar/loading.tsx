import { CmsListSkeleton } from "@/components/admin/CmsUiPrimitives";

export default function CalendarLoading() {
  return (
    <div className="min-h-screen editorial-bg px-5 md:px-10 py-16">
      <div className="max-w-[1200px] mx-auto space-y-8">
        <div className="space-y-3">
          <div className="h-3 w-36 rounded-full cms-skeleton-shimmer" />
          <div className="h-12 w-72 sm:w-96 rounded-xl cms-skeleton-shimmer" />
          <div className="h-4 w-80 rounded-full cms-skeleton-shimmer" />
        </div>
        <CmsListSkeleton rows={6} showHeader />
      </div>
    </div>
  );
}
