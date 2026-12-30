import { WorkspaceGalleryView } from "@/components/admin/workspaces/WorkspaceRouteViews";

export default async function DynamicPortalGalleryPage({
  params,
}: {
  params: Promise<{ teamSlug: string }>;
}) {
  const { teamSlug } = await params;
  return (
    <WorkspaceGalleryView
      workspaceKey={decodeURIComponent(teamSlug)}
      isDynamicPortal
    />
  );
}
