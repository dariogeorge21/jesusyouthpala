"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { MOTION_DURATIONS, MOTION_EASINGS, MOTION_SPRINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";
import { signOutAction } from "@/app/(admin)/actions";
import type { WorkspaceSwitchOption } from "@/lib/admin/server-workspaces";
import type { AdminSession } from "@/lib/auth/types";
import {
  getPrimaryWorkspacePath,
  getWorkspaceBasePath,
  getWorkspaceContextFromPathname,
  getWorkspacePermissions,
} from "@/lib/auth/workspaces";
import { Win10Spinner, dispatchCmsRouteLoading } from "./CmsLoadingIndicator";
import { R2StorageBanner, type QuotaResponse } from "./R2StorageBanner";

interface NavLink {
  href: string;
  label: string;
  visible: boolean;
}

function SignOutShimmerButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={`rounded-full bg-primary text-on-primary px-3.5 py-1.5 font-label text-label-xs uppercase inline-flex items-center gap-2 hover:bg-on-secondary disabled:opacity-85 transition-colors cursor-pointer ${
        pending ? "cms-btn-shimmer" : ""
      }`}
    >
      {pending && (
        <Win10Spinner
          size="sm"
          className="text-on-primary"
          label="Signing out"
        />
      )}
      <span>{pending ? "Signing Out…" : "Sign Out"}</span>
    </button>
  );
}

export function AdminTopBar({
  session,
  workspaces = [],
}: {
  session: AdminSession;
  workspaces?: WorkspaceSwitchOption[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { prefersReducedMotion } = useMotionPrefs();
  const [switchingTo, setSwitchingTo] = useState<string | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setSwitchingTo(null);
    });
    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  const isSuper = session.role === "super_admin";
  const parsed = getWorkspaceContextFromPathname(pathname);
  const currentBase = parsed?.basePath ?? getPrimaryWorkspacePath(session);

  // Build ordered cycle list for Council left/right team switcher
  const orderedWorkspaces: WorkspaceSwitchOption[] = isSuper
    ? [
        workspaces.find((ws) => ws.basePath === "/council") ?? {
          slug: "zonal-council",
          name: "Zonal Council",
          basePath: "/council",
        },
        ...workspaces.filter((ws) => ws.basePath !== "/council"),
      ]
    : [];

  const currentIdx = orderedWorkspaces.findIndex(
    (ws) => ws.basePath === currentBase
  );
  const activeIndex = currentIdx >= 0 ? currentIdx : 0;

  const prevWorkspace =
    orderedWorkspaces.length > 1
      ? orderedWorkspaces[
          (activeIndex - 1 + orderedWorkspaces.length) %
            orderedWorkspaces.length
        ]
      : null;
  const nextWorkspace =
    orderedWorkspaces.length > 1
      ? orderedWorkspaces[(activeIndex + 1) % orderedWorkspaces.length]
      : null;

  const matchedWorkspace =
    workspaces.find((ws) => ws.basePath === currentBase) ??
    session.memberships
      .map((m) => ({
        slug: m.team_slug,
        name: m.team_name,
        basePath: getWorkspaceBasePath(m.team_slug),
      }))
      .find((ws) => ws.basePath === currentBase);

  const activeLabel = (
    matchedWorkspace?.name ??
    parsed?.label ??
    "Zonal Council"
  ).toUpperCase();

  const viewSiteHref =
    parsed && !parsed.isCouncil ? `/teams/${parsed.teamSlug}` : "/";

  const handleCycleWorkspace = (target: WorkspaceSwitchOption | null) => {
    if (!target || switchingTo) return;
    setSwitchingTo(target.basePath);
    dispatchCmsRouteLoading(target.basePath);
    router.push(target.basePath);
  };

  return (
    <>
      <header className="border-b border-primary/20 bg-warm-off-white/85 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={currentBase}
              className="inline-flex items-center gap-2.5 shrink-0"
            >
              <Image
                src="/jyLogo.png"
                alt="Jesus Youth Pala"
                width={32}
                height={32}
                className="w-8 h-8 object-contain rounded-full"
              />
              <span className="font-label text-label-sm uppercase text-on-surface">
                JY Pala CMS
              </span>
            </Link>
            <span className="hidden sm:inline-flex rounded-full border border-primary/20 bg-warm-sand px-2.5 py-0.5 font-label text-[10px] uppercase text-on-surface truncate">
              {activeLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline font-meta text-meta-sm text-on-surface-muted">
              {session.fullName}
            </span>
            <Link
              href={viewSiteHref}
              className="rounded-full border border-primary/25 px-3 py-1.5 font-label text-label-xs uppercase text-on-surface hover:bg-warm-sand transition-colors"
            >
              View Site ↗
            </Link>
            <form action={signOutAction}>
              <SignOutShimmerButton />
            </form>
          </div>
        </div>
      </header>

      {/* Top Large Typography Workspace Banner */}
      <div className="border-b border-primary/15 bg-soft-white/55 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-5 sm:py-6 flex flex-col items-center text-center gap-2">
          <span className="font-label text-[10px] tracking-[0.2em] uppercase text-on-surface-muted">
            {isSuper && orderedWorkspaces.length > 1
              ? `ACTIVE TEAM PORTAL · ${String(activeIndex + 1).padStart(2, "0")} / ${String(orderedWorkspaces.length).padStart(2, "0")}`
              : "CURRENTLY ACCESSING"}
          </span>

          <div className="w-full flex items-center justify-center gap-4 sm:gap-7">
            {isSuper && prevWorkspace && (
              <button
                type="button"
                onClick={() => handleCycleWorkspace(prevWorkspace)}
                disabled={switchingTo !== null}
                title={`Previous: ${prevWorkspace.name}`}
                aria-label={`Switch to previous team: ${prevWorkspace.name}`}
                className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-primary/25 bg-soft-white/95 text-on-surface shadow-[0_2px_0_0_rgba(111,78,55,0.18)] hover:bg-primary hover:text-on-primary hover:border-primary active:translate-y-[1px] active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-60 ${
                  switchingTo === prevWorkspace.basePath ? "cms-btn-shimmer" : ""
                }`}
              >
                {switchingTo === prevWorkspace.basePath ? (
                  <Win10Spinner
                    size="sm"
                    className="text-current"
                    label={`Opening ${prevWorkspace.name}`}
                  />
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                )}
              </button>
            )}

            <AnimatePresence mode="wait">
              <motion.h2
                key={activeLabel}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : MOTION_DURATIONS.fast,
                  ease: MOTION_EASINGS.reveal,
                }}
                className="font-display text-[32px] sm:text-[44px] md:text-[54px] leading-[1.02] tracking-[0.02em] uppercase text-on-surface"
              >
                {activeLabel}
              </motion.h2>
            </AnimatePresence>

            {isSuper && nextWorkspace && (
              <button
                type="button"
                onClick={() => handleCycleWorkspace(nextWorkspace)}
                disabled={switchingTo !== null}
                title={`Next: ${nextWorkspace.name}`}
                aria-label={`Switch to next team: ${nextWorkspace.name}`}
                className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-primary/25 bg-soft-white/95 text-on-surface shadow-[0_2px_0_0_rgba(111,78,55,0.18)] hover:bg-primary hover:text-on-primary hover:border-primary active:translate-y-[1px] active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-60 ${
                  switchingTo === nextWorkspace.basePath ? "cms-btn-shimmer" : ""
                }`}
              >
                {switchingTo === nextWorkspace.basePath ? (
                  <Win10Spinner
                    size="sm"
                    className="text-current"
                    label={`Opening ${nextWorkspace.name}`}
                  />
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export function AdminSidebar({
  session,
  quota,
}: {
  session: AdminSession;
  quota: QuotaResponse;
}) {
  const pathname = usePathname();
  const { prefersReducedMotion } = useMotionPrefs();
  const [loadingHref, setLoadingHref] = useState<string | null>(null);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setLoadingHref(null);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname]);

  const isSuper = session.role === "super_admin";
  const parsedPath = getWorkspaceContextFromPathname(pathname);
  const fallbackBase = getPrimaryWorkspacePath(session);
  const activeBasePath = parsedPath?.basePath ?? fallbackBase;
  const isCouncil = parsedPath ? parsedPath.isCouncil : isSuper;

  const activeMembership = session.memberships.find(
    (m) => m.team_slug === (parsedPath?.teamSlug ?? "")
  );

  const perms = getWorkspacePermissions({
    session,
    teamId: activeMembership?.team_id ?? null,
    teamSlug:
      parsedPath?.teamSlug ??
      session.memberships[0]?.team_slug ??
      "zonal-council",
    isCouncil,
  });

  const navLinks: NavLink[] = [
    { href: activeBasePath, label: "Overview", visible: true },
    {
      href: `${activeBasePath}/teams`,
      label: "Teams",
      visible: isCouncil && perms.canTeams,
    },
    {
      href: `${activeBasePath}/team-members`,
      label: "Groups & Members",
      visible: perms.canGroups || perms.canMembers,
    },
    {
      href: `${activeBasePath}/gatherings`,
      label: "Gathering Calendar",
      visible: perms.canCalendar,
    },
    {
      href: `${activeBasePath}/prayer-corner`,
      label: "Prayer Corner",
      visible: perms.canPrayerCorner || perms.canReadPrivatePrayerRequests,
    },
    {
      href: `${activeBasePath}/prayers`,
      label: "Prayers (Markdown)",
      visible: perms.canPrayers,
    },
    {
      href: `${activeBasePath}/gallery`,
      label: "Gallery & Videos",
      visible: perms.canGalleryImages || perms.canGalleryVideos,
    },
    {
      href: `${activeBasePath}/activities`,
      label: "Activities & Notices",
      visible:
        perms.canReadActivities ||
        perms.canCreateActivities ||
        perms.canReadAnnouncements ||
        perms.canCreateAnnouncements,
    },
    {
      href: `${activeBasePath}/media`,
      label: "Storage",
      visible: true,
    },
    {
      href: `${activeBasePath}/users`,
      label: "Access & Permissions",
      visible: isCouncil && perms.canUsers,
    },
  ].filter((item) => item.visible);

  return (
    <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto no-scrollbar">
      <nav
        aria-label="Workspace Modules"
        className="rounded-deck border border-primary/20 bg-soft-white/75 p-3 space-y-1"
      >
        {navLinks.map((item) => {
          const active =
            item.href === activeBasePath
              ? pathname === activeBasePath
              : pathname.startsWith(item.href);
          const isLoadingItem = loadingHref === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                if (item.href !== pathname) {
                  setLoadingHref(item.href);
                }
              }}
              aria-busy={isLoadingItem || undefined}
              className={`cms-btn-press relative flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 font-label text-label-xs uppercase transition-colors overflow-hidden ${
                active
                  ? "text-on-primary"
                  : isLoadingItem
                    ? "cms-btn-shimmer bg-warm-sand/90 border border-primary/30 text-on-surface"
                    : "text-on-surface hover:bg-warm-sand/70"
              }`}
            >
              {active && (
                <motion.span
                  layoutId={
                    prefersReducedMotion ? undefined : "admin-sidebar-active-pill"
                  }
                  transition={MOTION_SPRINGS.navDot}
                  className="absolute inset-0 rounded-xl bg-primary z-0"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 truncate">{item.label}</span>
              {isLoadingItem && (
                <span className="relative z-10">
                  <Win10Spinner
                    size="sm"
                    className={active ? "text-on-primary" : "text-primary"}
                    label={`Loading ${item.label}`}
                  />
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <R2StorageBanner
        quota={quota}
        storageHref={`${activeBasePath}/media`}
      />
    </aside>
  );
}
