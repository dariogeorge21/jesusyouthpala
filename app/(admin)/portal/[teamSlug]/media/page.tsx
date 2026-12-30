import { WorkspaceMediaView } from "@/components/admin/workspaces/WorkspaceRouteViews";

export default async function DynamicPortalMediaPage({
  params,
}: {
  params: Promise<{ teamSlug: string }>;
}) {
  const { teamSlug } = await params;
  return (
    <WorkspaceMediaView
      workspaceKey={decodeURIComponent(teamSlug)}
      isDynamicPortal
    />
  );
}
