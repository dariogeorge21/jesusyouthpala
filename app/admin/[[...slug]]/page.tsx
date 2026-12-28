import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CmsWorkspaceLoading } from "@/components/admin/CmsLoadingIndicator";
import { requireAdminPageSession } from "@/lib/auth/rbac";
import { translateLegacyAdminPath } from "@/lib/auth/workspaces";

async function LegacyAdminRedirect({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<React.ReactNode> {
  const session = await requireAdminPageSession();
  const { slug } = await params;
  const legacyPath =
    slug && slug.length > 0 ? `/admin/${slug.join("/")}` : "/admin";
  redirect(translateLegacyAdminPath(legacyPath, session));
}

export default function LegacyAdminCatchAllPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen editorial-bg px-5 md:px-10 py-8">
          <div className="max-w-5xl mx-auto">
            <CmsWorkspaceLoading />
          </div>
        </div>
      }
    >
      <LegacyAdminRedirect params={params} />
    </Suspense>
  );
}
