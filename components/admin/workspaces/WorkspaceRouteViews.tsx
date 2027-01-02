import { Suspense, type ReactNode } from "react";
import { ActivitiesManager } from "@/components/admin/ActivitiesManager";
import { CmsWorkspaceLoading } from "@/components/admin/CmsLoadingIndicator";
import { CmsContentCrossfade } from "@/components/admin/CmsUiPrimitives";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { GatheringsManager } from "@/components/admin/GatheringsManager";
import { MaterialsManager } from "@/components/admin/MaterialsManager";
import { MediaLibraryManager } from "@/components/admin/MediaLibraryManager";
import { PrayerCornerManager } from "@/components/admin/PrayerCornerManager";
import { PrayersManager } from "@/components/admin/PrayersManager";
import { TeamMembersManager } from "@/components/admin/TeamMembersManager";
import { TeamsManager } from "@/components/admin/TeamsManager";
import { UsersManager } from "@/components/admin/UsersManager";
import { WorkspaceOverviewClient } from "@/components/admin/workspaces/WorkspaceOverviewClient";
import {
  loadCouncilTeamsPageData,
  loadCouncilUsersPageData,
  loadWorkspaceActivitiesPageData,
  loadWorkspaceGalleryPageData,
  loadWorkspaceGatheringsPageData,
  loadWorkspaceMaterialsPageData,
  loadWorkspaceMediaPageData,
  loadWorkspaceMembersPageData,
  loadWorkspaceOverviewData,
  loadWorkspacePrayerCornerPageData,
  loadWorkspacePrayersPageData,
  requireWorkspaceContext,
} from "@/lib/admin/server-workspaces";

interface WorkspaceViewProps {
  workspaceKey: string;
  isDynamicPortal?: boolean;
}

/**
 * Ensures every workspace route wraps uncached auth/session and data reads in `<Suspense>`
 * so Next.js instant navigations render an immediate shell instead of blocking.
 */
function WorkspaceSuspenseBoundary({ children }: { children: ReactNode }) {
  return <Suspense fallback={<CmsWorkspaceLoading />}>{children}</Suspense>;
}

async function WorkspaceOverviewContent({
  workspaceKey,
  isDynamicPortal,
}: WorkspaceViewProps) {
  const ctx = await requireWorkspaceContext(workspaceKey, { isDynamicPortal });
  const overview = await loadWorkspaceOverviewData(ctx);

  return (
    <CmsContentCrossfade>
      <WorkspaceOverviewClient
        workspaceKey={ctx.workspaceKey}
        basePath={ctx.basePath}
        teamName={ctx.teamName}
        teamDescription={ctx.teamDescription}
        isCouncil={ctx.isCouncil}
        permissions={ctx.permissions}
        counts={overview.counts}
        quota={overview.quota}
        workspaces={overview.workspaces}
      />
    </CmsContentCrossfade>
  );
}

export function WorkspaceOverviewView(props: WorkspaceViewProps) {
  return (
    <WorkspaceSuspenseBoundary>
      <WorkspaceOverviewContent {...props} />
    </WorkspaceSuspenseBoundary>
  );
}

async function WorkspaceMembersContent({
  workspaceKey,
  isDynamicPortal,
}: WorkspaceViewProps) {
  const ctx = await requireWorkspaceContext(workspaceKey, { isDynamicPortal });
  const data = await loadWorkspaceMembersPageData(ctx);

  return (
    <CmsContentCrossfade>
      <TeamMembersManager
        teams={data.teams}
        initialGroups={data.groups}
        initialMembers={data.members}
        canManageGroups={data.canManageGroups}
        canManageMembers={data.canManageMembers}
      />
    </CmsContentCrossfade>
  );
}

export function WorkspaceMembersView(props: WorkspaceViewProps) {
  return (
    <WorkspaceSuspenseBoundary>
      <WorkspaceMembersContent {...props} />
    </WorkspaceSuspenseBoundary>
  );
}

async function WorkspaceGatheringsContent({
  workspaceKey,
  isDynamicPortal,
}: WorkspaceViewProps) {
  const ctx = await requireWorkspaceContext(workspaceKey, { isDynamicPortal });
  const data = await loadWorkspaceGatheringsPageData(ctx);

  return (
    <CmsContentCrossfade>
      <GatheringsManager
        initialGatherings={data.gatherings}
        allowedTeams={data.allowedTeams}
        teamGroups={data.teamGroups}
        teamMembers={data.teamMembers}
        isSuperAdmin={data.isCouncilScope}
      />
    </CmsContentCrossfade>
  );
}

export function WorkspaceGatheringsView(props: WorkspaceViewProps) {
  return (
    <WorkspaceSuspenseBoundary>
      <WorkspaceGatheringsContent {...props} />
    </WorkspaceSuspenseBoundary>
  );
}

async function WorkspacePrayerCornerContent({
  workspaceKey,
  isDynamicPortal,
}: WorkspaceViewProps) {
  const ctx = await requireWorkspaceContext(workspaceKey, { isDynamicPortal });
  const data = await loadWorkspacePrayerCornerPageData(ctx);

  return (
    <CmsContentCrossfade>
      <PrayerCornerManager
        initialSettings={data.settings}
        initialRequests={data.requests}
        canManageSettings={data.canManageSettings}
      />
    </CmsContentCrossfade>
  );
}

export function WorkspacePrayerCornerView(props: WorkspaceViewProps) {
  return (
    <WorkspaceSuspenseBoundary>
      <WorkspacePrayerCornerContent {...props} />
    </WorkspaceSuspenseBoundary>
  );
}

async function WorkspacePrayersContent({
  workspaceKey,
  isDynamicPortal,
}: WorkspaceViewProps) {
  const ctx = await requireWorkspaceContext(workspaceKey, { isDynamicPortal });
  const data = await loadWorkspacePrayersPageData(ctx);

  return (
    <CmsContentCrossfade>
      <PrayersManager initialPrayers={data.prayers} />
    </CmsContentCrossfade>
  );
}

export function WorkspacePrayersView(props: WorkspaceViewProps) {
  return (
    <WorkspaceSuspenseBoundary>
      <WorkspacePrayersContent {...props} />
    </WorkspaceSuspenseBoundary>
  );
}

async function WorkspaceMaterialsContent({
  workspaceKey,
  isDynamicPortal,
}: WorkspaceViewProps) {
  const ctx = await requireWorkspaceContext(workspaceKey, { isDynamicPortal });
  const data = await loadWorkspaceMaterialsPageData(ctx);

  return (
    <CmsContentCrossfade>
      <MaterialsManager initialMaterials={data.materials} />
    </CmsContentCrossfade>
  );
}

export function WorkspaceMaterialsView(props: WorkspaceViewProps) {
  return (
    <WorkspaceSuspenseBoundary>
      <WorkspaceMaterialsContent {...props} />
    </WorkspaceSuspenseBoundary>
  );
}

async function WorkspaceGalleryContent({
  workspaceKey,
  isDynamicPortal,
}: WorkspaceViewProps) {
  const ctx = await requireWorkspaceContext(workspaceKey, { isDynamicPortal });
  const data = await loadWorkspaceGalleryPageData(ctx);

  return (
    <CmsContentCrossfade>
      <GalleryManager
        initialItems={data.items}
        allowedTeams={data.allowedTeams}
        canManageImages={data.canManageImages}
        canManageVideos={data.canManageVideos}
        isSuperAdmin={data.isCouncilScope}
      />
    </CmsContentCrossfade>
  );
}

export function WorkspaceGalleryView(props: WorkspaceViewProps) {
  return (
    <WorkspaceSuspenseBoundary>
      <WorkspaceGalleryContent {...props} />
    </WorkspaceSuspenseBoundary>
  );
}

async function WorkspaceActivitiesContent({
  workspaceKey,
  isDynamicPortal,
}: WorkspaceViewProps) {
  const ctx = await requireWorkspaceContext(workspaceKey, { isDynamicPortal });
  const data = await loadWorkspaceActivitiesPageData(ctx);

  return (
    <CmsContentCrossfade>
      <ActivitiesManager
        initialActivities={data.activities}
        initialAnnouncements={data.announcements}
        allowedTeams={data.allowedTeams}
        canReadActivities={data.canReadActivities}
        canCreateActivities={data.canCreateActivities}
        canReadAnnouncements={data.canReadAnnouncements}
        canCreateAnnouncements={data.canCreateAnnouncements}
        isSuperAdmin={data.isCouncilScope}
      />
    </CmsContentCrossfade>
  );
}

export function WorkspaceActivitiesView(props: WorkspaceViewProps) {
  return (
    <WorkspaceSuspenseBoundary>
      <WorkspaceActivitiesContent {...props} />
    </WorkspaceSuspenseBoundary>
  );
}

async function WorkspaceMediaContent({
  workspaceKey,
  isDynamicPortal,
}: WorkspaceViewProps) {
  const ctx = await requireWorkspaceContext(workspaceKey, { isDynamicPortal });
  const data = await loadWorkspaceMediaPageData(ctx);

  return (
    <CmsContentCrossfade>
      <MediaLibraryManager
        initialAssets={data.assets}
        initialQuota={data.quota}
        canDeleteAll={data.canDeleteAll}
        currentUserId={data.currentUserId}
      />
    </CmsContentCrossfade>
  );
}

export function WorkspaceMediaView(props: WorkspaceViewProps) {
  return (
    <WorkspaceSuspenseBoundary>
      <WorkspaceMediaContent {...props} />
    </WorkspaceSuspenseBoundary>
  );
}

async function CouncilTeamsContent() {
  const ctx = await requireWorkspaceContext("council");
  const data = await loadCouncilTeamsPageData(ctx);

  return (
    <CmsContentCrossfade>
      <TeamsManager initialTeams={data.teams} />
    </CmsContentCrossfade>
  );
}

export function CouncilTeamsView() {
  return (
    <WorkspaceSuspenseBoundary>
      <CouncilTeamsContent />
    </WorkspaceSuspenseBoundary>
  );
}

async function CouncilUsersContent() {
  const ctx = await requireWorkspaceContext("council");
  const data = await loadCouncilUsersPageData(ctx);

  return (
    <CmsContentCrossfade>
      <UsersManager
        initialUsers={data.users}
        teams={data.teams}
        currentUserId={ctx.session.userId}
      />
    </CmsContentCrossfade>
  );
}

export function CouncilUsersView() {
  return (
    <WorkspaceSuspenseBoundary>
      <CouncilUsersContent />
    </WorkspaceSuspenseBoundary>
  );
}
