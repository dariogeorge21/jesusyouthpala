import { WorkspaceActivitiesView } from "@/components/admin/workspaces/WorkspaceRouteViews";

export default async function DynamicPortalActivitiesPage({
  params,
}: {
  params: Promise<{ teamSlug: string }>;
}) {
  const { teamSlug } = await params;
  return (
    <WorkspaceActivitiesView
      workspaceKey={decodeURIComponent(teamSlug)}
      isDynamicPortal
    />
  );
}
