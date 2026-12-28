import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { signOutAction } from "@/app/(admin)/actions";
import { AuthLogoNavbar } from "@/components/auth/AuthLogoNavbar";
import { getAdminAuthState } from "@/lib/auth/rbac";
import { getPrimaryWorkspacePath } from "@/lib/auth/workspaces";

export const metadata: Metadata = {
  title: "Access Pending — Jesus Youth Pala",
  description: "Your Jesus Youth Pala team account is awaiting Council activation.",
};

function getFriendlyMessage(
  reasonCode: "unassigned" | "disabled" | "unavailable"
) {
  switch (reasonCode) {
    case "disabled":
      return {
        title: "Account Paused",
        body: "Your access to the content portal has been paused. Please reach out to your Zonal Council coordinator if you need it restored.",
      };
    case "unavailable":
      return {
        title: "Unable to Verify Access",
        body: "We could not verify your permissions right now. Please try signing out and signing back in, or contact your Zonal Council coordinator.",
      };
    case "unassigned":
    default:
      return {
        title: "Access Pending",
        body: "You are signed in, but your account has not been assigned to a ministry team yet. Please contact the Zonal Council coordinator to activate your access.",
      };
  }
}

async function PendingAccessContent() {
  await connection();
  const authState = await getAdminAuthState();

  if (authState.status === "unauthenticated") {
    redirect("/login");
  }

  if (authState.status === "authorized") {
    redirect(getPrimaryWorkspacePath(authState.session));
  }

  const copy = getFriendlyMessage(authState.reasonCode);

  return (
    <div className="w-full max-w-md rounded-deck announcements-glass p-8 sm:p-10 space-y-6">
      <div className="border-b border-primary/20 pb-5">
        <span className="font-label text-label-xs uppercase text-on-surface-muted">
          JESUS YOUTH PALA · TEAM PORTAL
        </span>
        <h1 className="mt-2 font-display text-[32px] leading-[1.1] text-on-surface">
          {copy.title}
        </h1>
      </div>

      <p className="font-body text-body-sm text-on-surface-muted text-pretty">
        {copy.body}
      </p>

      {authState.email && (
        <div className="rounded-xl border border-primary/15 bg-soft-white/75 px-4 py-3 text-xs text-on-surface-muted">
          Signed in as{" "}
          <span className="font-medium text-on-surface">{authState.email}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <form action={signOutAction}>
          <button
            type="submit"
            className="rounded-xl bg-primary text-on-primary px-5 py-2.5 font-label text-label-xs uppercase hover:bg-on-secondary transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </form>
        <Link
          href="/"
          className="rounded-xl border border-primary/25 px-5 py-2.5 font-label text-label-xs uppercase text-on-surface hover:bg-warm-sand transition-colors"
        >
          Return to Website
        </Link>
      </div>
    </div>
  );
}

export default function PendingAccessPage() {
  return (
    <div className="min-h-screen editorial-bg text-on-surface flex flex-col justify-between">
      <main className="flex-1 flex flex-col items-center justify-center px-5 py-10 gap-3.5">
        <AuthLogoNavbar />
        <Suspense
          fallback={
            <div className="w-full max-w-md h-64 rounded-deck cms-skeleton-shimmer" />
          }
        >
          <PendingAccessContent />
        </Suspense>
      </main>
      <footer className="px-5 py-6 text-center font-meta text-meta-sm text-on-surface-muted">
        Jesus Youth Pala · Ministry Content Portal
      </footer>
    </div>
  );
}
