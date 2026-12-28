import { WorkspaceMembersView } from "@/components/admin/workspaces/WorkspaceRouteViews";

export default async function DynamicPortalMembersPage({
  params,
}: {
  params: Promise<{ teamSlug: string }>;
}) {
  const { teamSlug } = await params;
  return (
    <WorkspaceMembersView
      workspaceKey={decodeURIComponent(teamSlug)}
      isDynamicPortal
    />
  );
}
