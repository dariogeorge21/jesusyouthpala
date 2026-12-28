import { WorkspaceOverviewView } from "@/components/admin/workspaces/WorkspaceRouteViews";

export default async function DynamicPortalOverviewPage({
  params,
}: {
  params: Promise<{ teamSlug: string }>;
}) {
  const { teamSlug } = await params;
  return (
    <WorkspaceOverviewView
      workspaceKey={decodeURIComponent(teamSlug)}
      isDynamicPortal
    />
  );
}
