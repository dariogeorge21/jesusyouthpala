import { WorkspacePrayerCornerView } from "@/components/admin/workspaces/WorkspaceRouteViews";

export default async function DynamicPortalPrayerCornerPage({
  params,
}: {
  params: Promise<{ teamSlug: string }>;
}) {
  const { teamSlug } = await params;
  return (
    <WorkspacePrayerCornerView
      workspaceKey={decodeURIComponent(teamSlug)}
      isDynamicPortal
    />
  );
}
