import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthLogoNavbar } from "@/components/auth/AuthLogoNavbar";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Login — Jesus Youth Pala",
  description: "Council and Ministry Team login for Jesus Youth Pala.",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen editorial-bg flex flex-col justify-between">
      <main className="flex-1 flex flex-col items-center justify-center px-5 py-10 gap-3.5">
        {/* Centered auth navigation blended right above the login card */}
        <AuthLogoNavbar />

        <div className="w-full max-w-md rounded-deck announcements-glass p-8 sm:p-10">
          <div className="border-b border-primary/20 pb-5">
            <span className="font-label text-label-xs uppercase text-on-surface-muted">
              JESUS YOUTH PALA · LOGIN PORTAL
            </span>
            <h1 className="mt-2 font-display text-[32px] leading-[1.1] text-on-surface">
              Ministry <em className="italic">Sign In</em>
            </h1>
            <p className="mt-2 font-body text-body-xs text-on-surface-muted text-pretty">
              Zonal Council and assigned Ministry Team coordinators can sign in below.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="mt-8 space-y-5" aria-busy="true">
                <div className="space-y-2">
                  <div className="h-3 w-24 rounded-full cms-skeleton-shimmer" />
                  <div className="h-12 w-full rounded-xl cms-skeleton-shimmer" />
                </div>
                <div className="space-y-2">
                  <div className="h-3 w-20 rounded-full cms-skeleton-shimmer" />
                  <div className="h-12 w-full rounded-xl cms-skeleton-shimmer" />
                </div>
                <div className="h-12 w-full rounded-xl cms-skeleton-shimmer" />
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>
      </main>

      <footer className="px-5 py-6 text-center font-meta text-meta-sm text-on-surface-muted">
        Accounts are provisioned exclusively by the Zonal Council.
      </footer>
    </div>
  );
}
