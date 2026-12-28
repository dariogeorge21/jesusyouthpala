"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { WorkspaceSwitchOption } from "@/lib/admin/server-workspaces";
import type { WorkspacePermissions } from "@/lib/auth/workspaces";
import { HoldPortalButton } from "../HoldPortalButton";
import { MagneticManageButton } from "../MagneticManageButton";
import type { QuotaResponse } from "../R2StorageBanner";
import { R2StorageBanner } from "../R2StorageBanner";

interface ModuleCard {
  title: string;
  count: number | string;
  href: string;
  note: string;
  visible: boolean;
}

export function WorkspaceOverviewClient({
  workspaceKey,
  basePath,
  teamName,
  teamDescription,
  isCouncil,
  permissions,
  counts,
  quota,
  workspaces,
}: {
  workspaceKey: string;
  basePath: string;
  teamName: string;
  teamDescription: string;
  isCouncil: boolean;
  permissions: WorkspacePermissions;
  counts: {
    teamsOrGroups: number;
    members: number;
    gatherings: number;
    prayers: number;
    prayerRequests: number;
    gallery: number;
    activitiesAndNotices: number;
  };
  quota: QuotaResponse;
  workspaces: WorkspaceSwitchOption[];
}) {
  const pathname = usePathname();
  const isCampus = workspaceKey === "campus";
  const isIntercession = workspaceKey === "intercession";
  const [navigatingHref, setNavigatingHref] = useState<string | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setNavigatingHref(null);
    });
    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  const eyebrow = isCouncil
    ? "ZONAL COUNCIL COMMAND CENTER"
    : isCampus
      ? "CAMPUS MINISTRY PORTAL"
      : isIntercession
        ? "INTERCESSION MINISTRY PORTAL"
        : `${teamName.toUpperCase()} PORTAL`;

  const headline = isCouncil ? (
    <>
      Zonal <em className="italic">Control Center</em>
    </>
  ) : isCampus ? (
    <>
      Campus <em className="italic">Fellowships &amp; Units</em>
    </>
  ) : isIntercession ? (
    <>
      Intercession <em className="italic">&amp; Prayer Watch</em>
    </>
  ) : (
    <>
      {teamName} <em className="italic">Workspace</em>
    </>
  );

  const cards: ModuleCard[] = [
    {
      title: "Teams Directory",
      count: counts.teamsOrGroups,
      href: `${basePath}/teams`,
      note: "Manage Ministry Teams & Coordinators",
      visible: isCouncil && permissions.canTeams,
    },
    {
      title: isCampus
        ? "College Units & Members"
        : permissions.canGroups
          ? "Sub-Teams & Members"
          : "Team Members",
      count: isCouncil ? counts.members : `${counts.teamsOrGroups} / ${counts.members}`,
      href: `${basePath}/team-members`,
      note: isCampus
        ? "Manage colleges, sub-teams & coordinators"
        : permissions.canGroups
          ? "Groups/Sub-teams & member roster"
          : "Roster & coordinator directory",
      visible: permissions.canGroups || permissions.canMembers,
    },
    {
      title: isCouncil ? "All Zone Gatherings" : "Team Gatherings",
      count: counts.gatherings,
      href: `${basePath}/gatherings`,
      note: isCouncil
        ? "Weekly & dedicated schedules across Pala"
        : `Schedules & venues led by ${teamName}`,
      visible: permissions.canCalendar,
    },
    {
      title: "Prayer Corner",
      count: counts.prayerRequests,
      href: `${basePath}/prayer-corner`,
      note: permissions.canPrayerCorner
        ? "Public, Private, Pray Counter & WhatsApp"
        : "Private Prayer Requests & Pray Counter",
      visible:
        permissions.canPrayerCorner ||
        permissions.canReadPrivatePrayerRequests,
    },
    {
      title: "Prayers Library",
      count: counts.prayers,
      href: `${basePath}/prayers`,
      note: "Markdown, Normal Text & Drive Links",
      visible: permissions.canPrayers,
    },
    {
      title: isCouncil ? "Zone Gallery & Videos" : "Team Gallery & Videos",
      count: counts.gallery,
      href: `${basePath}/gallery`,
      note: "Stored Photos & Instagram Reels",
      visible: permissions.canGalleryImages || permissions.canGalleryVideos,
    },
    {
      title: isCouncil ? "Activities & Notices" : "Team Activities & Notices",
      count: counts.activitiesAndNotices,
      href: `${basePath}/activities`,
      note:
        permissions.canCreateActivities || permissions.canCreateAnnouncements
          ? "Stories & Announcements on Home"
          : "Read-only feed for your team",
      visible:
        permissions.canReadActivities ||
        permissions.canCreateActivities ||
        permissions.canReadAnnouncements ||
        permissions.canCreateAnnouncements,
    },
  ].filter((c) => c.visible);

  return (
    <div className="space-y-8">
      <div className="rounded-deck announcements-glass p-6 sm:p-8">
        <div className="max-w-2xl">
          <span className="font-label text-label-xs uppercase text-on-surface-muted">
            {eyebrow}
          </span>
          <h1 className="mt-2 font-display text-[32px] sm:text-[40px] leading-[1.1] text-on-surface">
            {headline}
          </h1>
          <p className="mt-2 font-body text-body-sm text-on-surface-muted">
            {teamDescription ||
              `Dedicated management portal for ${teamName}, scoped to your granted permissions.`}
          </p>
        </div>
      </div>

      {/* Tailored quick-guidance strip for specialized ministry workflows */}
      {isCampus && (permissions.canGroups || permissions.canMembers) && (
        <div className="rounded-2xl border border-primary/20 bg-soft-white/85 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-label text-label-xs uppercase text-on-surface-muted">
              CAMPUS SUB-TEAMS &amp; UNITS
            </span>
            <p className="mt-1 font-body text-body-sm text-on-surface">
              Create college fellowships, assign campus coordinators, and manage weekly meeting schedules in Gathering Calendar.
            </p>
          </div>
          <Link
            href={`${basePath}/team-members`}
            className="rounded-xl bg-primary text-on-primary px-4 py-2.5 font-label text-label-xs uppercase hover:bg-on-secondary transition-colors shrink-0"
          >
            Manage Colleges &amp; Members →
          </Link>
        </div>
      )}

      {isIntercession &&
        (permissions.canPrayerCorner ||
          permissions.canPrayers ||
          permissions.canReadPrivatePrayerRequests) && (
          <div className="rounded-2xl border border-primary/20 bg-soft-white/85 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-label text-label-xs uppercase text-on-surface-muted">
                INTERCESSION WATCH
              </span>
              <p className="mt-1 font-body text-body-sm text-on-surface">
                Pray over private intentions with the Amen counter, moderate Prayer Corner requests, or publish prayers.
              </p>
            </div>
            <Link
              href={`${basePath}/prayer-corner`}
              className="rounded-xl bg-primary text-on-primary px-4 py-2.5 font-label text-label-xs uppercase hover:bg-on-secondary transition-colors shrink-0"
            >
              Open Prayer Corner →
            </Link>
          </div>
        )}

      <div className="rounded-deck border border-primary/20 bg-soft-white/85 overflow-hidden divide-y divide-primary/15">
        {cards.map((card, idx) => (
          <div
            key={card.title}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5 px-5 sm:px-6 py-4 hover:bg-warm-sand/35 transition-colors"
          >
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <span className="font-meta text-xs text-on-surface-muted tabular-nums w-6 shrink-0 pt-0.5 sm:pt-0">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <div className="font-label text-label-xs uppercase text-on-surface">
                  {card.title}
                </div>
                <p className="mt-0.5 font-body text-xs text-on-surface-muted truncate">
                  {card.note}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-5 pl-10 sm:pl-0 shrink-0">
              <span className="font-display text-2xl sm:text-[28px] leading-none text-on-surface tabular-nums">
                {card.count}
              </span>
              <MagneticManageButton
                href={card.href}
                label="Manage ↗"
                loading={navigatingHref === card.href}
                onNavigate={(href) => setNavigatingHref(href)}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Individual Team Portal Launcher (Council Super Admin only) */}
      {isCouncil && permissions.isSuper && workspaces.length > 0 && (
        <div className="rounded-deck border border-primary/20 bg-soft-white/85 p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 pb-4">
            <div>
              <span className="font-label text-label-xs uppercase text-on-surface-muted">
                INDIVIDUAL TEAM PORTALS
              </span>
              <h2 className="mt-0.5 font-display text-2xl text-on-surface">
                Switch into Any Ministry Workspace
              </h2>
            </div>
            <span className="font-meta text-meta-sm text-on-surface-muted">
              {workspaces.length} active team sites · Press &amp; hold to open
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workspaces
              .filter((ws) => ws.basePath !== "/council")
              .map((ws, idx) => (
                <HoldPortalButton
                  key={ws.slug}
                  index={idx}
                  name={ws.name}
                  href={ws.basePath}
                  loading={navigatingHref === ws.basePath}
                  onConfirmed={(href) => setNavigatingHref(href)}
                />
              ))}
          </div>
        </div>
      )}

      <R2StorageBanner quota={quota} storageHref={`${basePath}/media`} />
    </div>
  );
}
