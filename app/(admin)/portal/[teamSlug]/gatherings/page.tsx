import { WorkspaceGatheringsView } from "@/components/admin/workspaces/WorkspaceRouteViews";

export default async function DynamicPortalGatheringsPage({
  params,
}: {
  params: Promise<{ teamSlug: string }>;
}) {
  const { teamSlug } = await params;
  return (
    <WorkspaceGatheringsView
      workspaceKey={decodeURIComponent(teamSlug)}
      isDynamicPortal
    />
  );
}
