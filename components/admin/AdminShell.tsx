"use client";

import {
  BookOpenIcon,
  CalendarDaysIcon,
  CloudIcon,
  DocumentDuplicateIcon,
  EnvelopeIcon,
  HeartIcon,
  HomeIcon,
  MegaphoneIcon,
  PhotoIcon,
  RectangleGroupIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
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

  // Build ordered cycle list for Council or users deliberately assigned > 2 teams
  const assignedWorkspaces: WorkspaceSwitchOption[] = [];
  const seenBases = new Set<string>();
  for (const m of session.memberships) {
    const basePath = getWorkspaceBasePath(m.team_slug);
    if (seenBases.has(basePath)) continue;
    seenBases.add(basePath);
    assignedWorkspaces.push({
      slug: m.team_slug,
      name: m.team_name,
      basePath,
    });
  }

  const orderedWorkspaces: WorkspaceSwitchOption[] = isSuper
    ? [
        workspaces.find((ws) => ws.basePath === "/council") ?? {
          slug: "zonal-council",
          name: "Zonal Council",
          basePath: "/council",
        },
        ...workspaces.filter((ws) => ws.basePath !== "/council"),
      ]
    : assignedWorkspaces.length > 2
      ? assignedWorkspaces
      : [];

  const canSwitchTeams = orderedWorkspaces.length > 1;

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
        <div className="max-w-[1440px] mx-auto px-3.5 sm:px-5 md:px-10 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href={currentBase}
              className="inline-flex items-center gap-2 sm:gap-2.5 shrink-0"
            >
              <Image
                src="/jyLogo.png"
                alt="Jesus Youth Pala"
                width={32}
                height={32}
                className="w-7 h-7 sm:w-8 sm:h-8 object-contain rounded-full shrink-0"
              />
              <span className="font-label text-[11px] sm:text-label-sm uppercase text-on-surface whitespace-nowrap">
                JY Pala
              </span>
            </Link>
            <span className="hidden lg:inline-flex rounded-full border border-primary/20 bg-warm-sand px-2.5 py-0.5 font-label text-[10px] uppercase text-on-surface truncate max-w-[200px]">
              {activeLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <span className="hidden md:inline font-meta text-meta-sm text-on-surface-muted truncate max-w-[160px]">
              {session.fullName}
            </span>
            <Link
              href={viewSiteHref}
              className="rounded-full border border-primary/25 px-2.5 sm:px-3 py-1.5 font-label text-[10px] sm:text-label-xs uppercase text-on-surface hover:bg-warm-sand transition-colors whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline">View </span>Site ↗
            </Link>
            <form action={signOutAction} className="shrink-0">
              <SignOutShimmerButton />
            </form>
          </div>
        </div>
      </header>

      {/* Top Large Typography Workspace Banner */}
      <div className="border-b border-primary/15 bg-soft-white/55 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-3.5 sm:px-5 md:px-10 py-4 sm:py-6 flex flex-col items-center text-center gap-1.5 sm:gap-2">
          <span className="font-label text-[9px] sm:text-[10px] tracking-[0.18em] sm:tracking-[0.2em] uppercase text-on-surface-muted">
            {canSwitchTeams
              ? `ACTIVE TEAM PORTAL · ${String(activeIndex + 1).padStart(2, "0")} / ${String(orderedWorkspaces.length).padStart(2, "0")}`
              : "CURRENTLY ACCESSING"}
          </span>

          <div className="w-full flex items-center justify-center gap-2.5 sm:gap-7">
            {canSwitchTeams && prevWorkspace && (
              <button
                type="button"
                onClick={() => handleCycleWorkspace(prevWorkspace)}
                disabled={switchingTo !== null}
                title={`Previous: ${prevWorkspace.name}`}
                aria-label={`Switch to previous team: ${prevWorkspace.name}`}
                className={`w-9 h-9 sm:w-12 sm:h-12 rounded-full border border-primary/25 bg-soft-white/95 text-on-surface shadow-[0_2px_0_0_rgba(111,78,55,0.18)] hover:bg-primary hover:text-on-primary hover:border-primary active:translate-y-[1px] active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-60 ${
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
                className="font-display text-[24px] sm:text-[42px] md:text-[54px] leading-[1.06] tracking-[0.02em] uppercase text-on-surface break-words max-w-full"
              >
                {activeLabel}
              </motion.h2>
            </AnimatePresence>

            {canSwitchTeams && nextWorkspace && (
              <button
                type="button"
                onClick={() => handleCycleWorkspace(nextWorkspace)}
                disabled={switchingTo !== null}
                title={`Next: ${nextWorkspace.name}`}
                aria-label={`Switch to next team: ${nextWorkspace.name}`}
                className={`w-9 h-9 sm:w-12 sm:h-12 rounded-full border border-primary/25 bg-soft-white/95 text-on-surface shadow-[0_2px_0_0_rgba(111,78,55,0.18)] hover:bg-primary hover:text-on-primary hover:border-primary active:translate-y-[1px] active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-60 ${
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
  const [desktopExpanded, setDesktopExpanded] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setLoadingHref(null);
      setMobileMenuOpen(false);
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

  const navLinks: (NavLink & {
    Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  })[] = [
    { href: activeBasePath, label: "Overview", visible: true, Icon: HomeIcon },
    {
      href: `${activeBasePath}/teams`,
      label: "Teams",
      visible: isCouncil && perms.canTeams,
      Icon: RectangleGroupIcon,
    },
    {
      href: `${activeBasePath}/team-members`,
      label: "Groups & Members",
      visible: perms.canGroups || perms.canMembers,
      Icon: UsersIcon,
    },
    {
      href: `${activeBasePath}/gatherings`,
      label: "Gathering Calendar",
      visible: perms.canCalendar,
      Icon: CalendarDaysIcon,
    },
    {
      href: `${activeBasePath}/prayer-corner`,
      label: "Prayer Corner",
      visible: perms.canPrayerCorner || perms.canReadPrivatePrayerRequests,
      Icon: HeartIcon,
    },
    {
      href: `${activeBasePath}/prayers`,
      label: "Prayers (Markdown)",
      visible: perms.canPrayers,
      Icon: BookOpenIcon,
    },
    {
      href: `${activeBasePath}/materials`,
      label: "Materials",
      visible: perms.canPrayers,
      Icon: DocumentDuplicateIcon,
    },
    {
      href: `${activeBasePath}/gallery`,
      label: "Gallery & Videos",
      visible: perms.canGalleryImages || perms.canGalleryVideos,
      Icon: PhotoIcon,
    },
    {
      href: `${activeBasePath}/activities`,
      label: "Activities & Notices",
      visible:
        perms.canReadActivities ||
        perms.canCreateActivities ||
        perms.canReadAnnouncements ||
        perms.canCreateAnnouncements,
      Icon: MegaphoneIcon,
    },
    {
      href: `${activeBasePath}/contacts`,
      label: "Contacts",
      visible: isCouncil && isSuper,
      Icon: EnvelopeIcon,
    },
    {
      href: `${activeBasePath}/media`,
      label: "Storage",
      visible: true,
      Icon: CloudIcon,
    },
    {
      href: `${activeBasePath}/users`,
      label: "Access & Permissions",
      visible: isCouncil && perms.canUsers,
      Icon: ShieldCheckIcon,
    },
  ].filter((item) => item.visible);

  const activeItem = navLinks.find((item) =>
    item.href === activeBasePath
      ? pathname === activeBasePath
      : pathname.startsWith(item.href)
  );

  const STORAGE_SIDEBAR_WARNING_BYTES = 7_500_000_000;
  const showSidebarStorageWarning =
    quota.usedBytes > STORAGE_SIDEBAR_WARNING_BYTES;

  // Pick up to 4 primary quick-nav items for the minimalistic mobile bottom bar
  const mobileQuickLinks = navLinks.slice(0, 4);

  const renderNavLink = (
    item: NavLink & {
      Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    },
    onNavigate?: () => void
  ) => {
    const active =
      item.href === activeBasePath
        ? pathname === activeBasePath
        : pathname.startsWith(item.href);
    const isLoadingItem = loadingHref === item.href;
    const { Icon } = item;

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => {
          if (item.href !== pathname) {
            setLoadingHref(item.href);
          }
          onNavigate?.();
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
        <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
          <Icon
            className={`h-4 w-4 shrink-0 ${
              active ? "text-on-primary" : "text-primary/75"
            }`}
            aria-hidden="true"
          />
          <span className="truncate">{item.label}</span>
        </span>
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
  };

  return (
    <>
      <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto no-scrollbar">
        <nav
          aria-label="Workspace Modules"
          className="rounded-deck border border-primary/20 bg-soft-white/80 p-3 overflow-hidden"
        >
          {/* Animated Chevron Toggle Header */}
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.innerWidth < 1024) {
                setMobileMenuOpen((v) => !v);
              } else {
                setDesktopExpanded((v) => !v);
              }
            }}
            aria-expanded={desktopExpanded}
            className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors hover:bg-warm-sand/60 cursor-pointer"
          >
            <div className="min-w-0">
              <span className="block font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                Workspace Menu
              </span>
              <span className="block truncate text-xs font-medium text-on-surface lg:hidden">
                {activeItem?.label ?? "Overview"}
              </span>
            </div>

            <motion.svg
              animate={
                prefersReducedMotion
                  ? undefined
                  : { rotate: desktopExpanded ? 180 : 0 }
              }
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="hidden lg:block h-4 w-4 shrink-0 text-on-surface-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </motion.svg>

            <motion.svg
              animate={
                prefersReducedMotion
                  ? undefined
                  : { rotate: mobileMenuOpen ? 180 : 0 }
              }
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden h-4 w-4 shrink-0 text-on-surface-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </motion.svg>
          </button>

          {/* Desktop Animated Collapsible List */}
          <AnimatePresence initial={false}>
            {desktopExpanded && (
              <motion.div
                key="desktop-nav-items"
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { height: "auto", opacity: 1 }
                }
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                }
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="hidden lg:block overflow-hidden"
              >
                <div className="mt-2 pt-2 border-t border-primary/10 space-y-1">
                  {navLinks.map((item) => renderNavLink(item))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mobile Inline Expandable List */}
          <AnimatePresence initial={false}>
            {mobileMenuOpen && (
              <motion.div
                key="mobile-inline-nav-items"
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { height: "auto", opacity: 1 }
                }
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                }
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="lg:hidden overflow-hidden"
              >
                <div className="mt-2 pt-2 border-t border-primary/10 space-y-1">
                  {navLinks.map((item) =>
                    renderNavLink(item, () => setMobileMenuOpen(false))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>

        {showSidebarStorageWarning && (
          <div className="hidden lg:block">
            <R2StorageBanner
              quota={quota}
              storageHref={`${activeBasePath}/media`}
            />
          </div>
        )}
      </aside>

      {/* Minimalistic Mobile Bottom Footer Navigation */}
      <footer
        aria-label="Mobile workspace navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-primary/15 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_22px_-12px_rgba(111,78,55,0.2)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {mobileQuickLinks.map((item) => {
            const active =
              item.href === activeBasePath
                ? pathname === activeBasePath
                : pathname.startsWith(item.href);
            const shortLabel =
              item.label === "Groups & Members"
                ? "Members"
                : item.label === "Gathering Calendar"
                  ? "Calendar"
                  : item.label === "Gallery & Videos"
                    ? "Gallery"
                    : item.label === "Activities & Notices"
                      ? "Notices"
                      : item.label === "Prayers (Markdown)"
                        ? "Prayers"
                        : item.label === "Access & Permissions"
                          ? "Access"
                          : item.label;

            const { Icon } = item;
            return (
              <Link
                key={`mob-${item.href}`}
                href={item.href}
                onClick={() => {
                  if (item.href !== pathname) setLoadingHref(item.href);
                  setMobileMenuOpen(false);
                }}
                className={`flex flex-col items-center justify-center gap-1 h-full px-1 transition-colors ${
                  active ? "text-primary font-semibold" : "text-on-surface-muted"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full text-[10px] leading-none">
                  {shortLabel}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            className={`flex flex-col items-center justify-center gap-1 h-full px-1 cursor-pointer transition-colors ${
              mobileMenuOpen
                ? "text-primary font-semibold"
                : "text-on-surface-muted"
            }`}
          >
            <motion.svg
              animate={
                prefersReducedMotion
                  ? undefined
                  : { rotate: mobileMenuOpen ? 180 : 0 }
              }
              transition={{ duration: 0.2 }}
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <polyline points="18 15 12 9 6 15" />
            </motion.svg>
            <span className="text-[10px] leading-none">Menu</span>
          </button>
        </div>
      </footer>

      {/* Mobile Slide-Up Full Menu Sheet (triggered from bottom footer Menu button) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 z-30 bg-black/30 backdrop-blur-[1px]"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="fixed bottom-16 inset-x-0 max-h-[72dvh] overflow-y-auto rounded-t-2xl border-t border-primary/20 bg-white p-4 pb-6 shadow-2xl space-y-3"
            >
              <div className="mx-auto h-1 w-10 rounded-full bg-primary/20" />
              <div className="space-y-1">
                {navLinks.map((item) =>
                  renderNavLink(item, () => setMobileMenuOpen(false))
                )}
              </div>
              {showSidebarStorageWarning && (
                <div className="pt-2 border-t border-primary/10">
                  <R2StorageBanner
                    quota={quota}
                    storageHref={`${activeBasePath}/media`}
                  />
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
