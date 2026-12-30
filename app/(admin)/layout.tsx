import { connection } from "next/server";
import { Suspense } from "react";
import { AdminSidebar, AdminTopBar } from "@/components/admin/AdminShell";
import { CmsRouteTransitionBar } from "@/components/admin/CmsLoadingIndicator";
import {
  loadWorkspaceSwitcherOptions,
  type WorkspaceSwitchOption,
} from "@/lib/admin/server-workspaces";
import { getAdminAuthState, isSuperAdmin } from "@/lib/auth/rbac";
import { getR2LimitsConfig } from "@/lib/r2/config";
import { fetchR2QuotaStatus } from "@/lib/r2/quota";

async function AdminTopBarSlot() {
  await connection();
  const authState = await getAdminAuthState();
  if (authState.status !== "authorized") {
    return (
      <header className="border-b border-primary/20 bg-warm-off-white/85 h-16" />
    );
  }
  const workspaces: WorkspaceSwitchOption[] = isSuperAdmin(authState.session)
    ? await loadWorkspaceSwitcherOptions()
    : [];

  return <AdminTopBar session={authState.session} workspaces={workspaces} />;
}

async function AdminSidebarSlot() {
  await connection();
  const authState = await getAdminAuthState();
  if (authState.status !== "authorized") {
    return <aside className="lg:col-span-3" />;
  }

  const quota = await fetchR2QuotaStatus();
  const limits = getR2LimitsConfig();

  return (
    <AdminSidebar
      session={authState.session}
      quota={{ ...quota, maxFileBytes: limits.maxFileBytes }}
    />
  );
}

async function AdminRouteTransitionSlot() {
  await connection();
  const authState = await getAdminAuthState();
  if (authState.status !== "authorized") {
    return null;
  }
  return <CmsRouteTransitionBar />;
}

export default function AdminWorkspaceGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen editorial-bg text-on-surface flex flex-col">
      <Suspense fallback={null}>
        <AdminRouteTransitionSlot />
      </Suspense>
      <Suspense
        fallback={
          <>
            <header className="border-b border-primary/20 bg-warm-off-white/85 h-16 px-5 md:px-10 flex items-center justify-between">
              <div className="h-6 w-36 rounded-full cms-skeleton-shimmer" />
              <div className="h-7 w-24 rounded-full cms-skeleton-shimmer" />
            </header>
            <div className="border-b border-primary/15 bg-soft-white/55 py-6 px-5 md:px-10 flex flex-col items-center gap-2.5">
              <div className="h-2.5 w-32 rounded-full cms-skeleton-shimmer" />
              <div className="h-11 w-full max-w-72 sm:max-w-96 rounded-xl cms-skeleton-shimmer" />
            </div>
          </>
        }
      >
        <AdminTopBarSlot />
      </Suspense>

      <div className="max-w-[1440px] w-full mx-auto px-3 sm:px-5 md:px-10 py-5 md:py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-8 items-start">
        <Suspense
          fallback={
            <aside className="lg:col-span-3 space-y-4">
              <div className="rounded-deck border border-primary/15 bg-soft-white/60 p-3 space-y-2">
                {[0, 1, 2, 3, 4, 5].map((item) => (
                  <div
                    key={item}
                    className="h-9 rounded-xl cms-skeleton-shimmer"
                  />
                ))}
              </div>
              <div className="h-28 rounded-2xl border border-primary/15 bg-soft-white/60 p-4 space-y-2">
                <div className="h-3 w-32 rounded-full cms-skeleton-shimmer" />
                <div className="h-2 w-full rounded-full cms-skeleton-shimmer" />
              </div>
            </aside>
          }
        >
          <AdminSidebarSlot />
        </Suspense>

        {/* Always render {children} so child segments are never dropped during instant validation */}
        <main className="lg:col-span-9 min-w-0 pb-24 lg:pb-0">{children}</main>
      </div>
    </div>
  );
}
