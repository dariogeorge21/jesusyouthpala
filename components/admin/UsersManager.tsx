"use client";

import { AnimatePresence } from "motion/react";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CmsAnimatedRow,
  CmsFeedbackBanner,
  HoldConfirmButton,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import type { SaveButtonPhase } from "@/components/admin/gallery/GalleryMotionPrimitives";
import {
  AccessUserDrawer,
  type AccessUserSavePayload,
  type AdminUserRow,
  type MembershipPermissionInput,
} from "@/components/admin/users/AccessUserDrawer";
import {
  emitCrudParticles,
  snapshotElementCenter,
  type ParticleOriginSnapshot,
} from "@/components/ui/CrudParticles";
import type { TeamRecord } from "@/lib/cms/types";

function summarizePermissions(m: MembershipPermissionInput): string[] {
  const tags: string[] = [];
  if (m.can_create_announcements) tags.push("Announcements (Write)");
  else if (m.can_read_announcements) tags.push("Announcements (Read)");
  if (m.can_create_activities) tags.push("Activities (Write)");
  else if (m.can_read_activities) tags.push("Activities (Read)");
  if (m.can_manage_team_members) tags.push("Members");
  if (m.can_manage_team_groups) tags.push("Groups");
  if (m.can_manage_gallery_images && m.can_manage_gallery_videos)
    tags.push("Gallery (All)");
  else if (m.can_manage_gallery_images) tags.push("Gallery (Images)");
  else if (m.can_manage_gallery_videos) tags.push("Gallery (Videos)");
  if (m.can_manage_calendar) tags.push("Calendar");
  if (m.can_read_private_prayer_requests) tags.push("Private Prayers");
  if (m.can_manage_prayers) tags.push("Prayers");
  if (m.can_manage_prayer_corner) tags.push("Prayer Corner");
  return tags;
}

export function UsersManager({
  initialUsers,
  teams,
  currentUserId,
}: {
  initialUsers: AdminUserRow[];
  teams: Pick<TeamRecord, "id" | "name" | "slug">[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [savePhase, setSavePhase] = useState<SaveButtonPhase>("idle");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [retryAction, setRetryAction] = useState<(() => Promise<void>) | null>(
    null
  );
  const [, startTransition] = useTransition();

  const [optimisticUsers, applyOptimisticUser] = useOptimistic(
    initialUsers,
    (
      state: AdminUserRow[],
      action:
        | { type: "toggle"; userId: string; isActive: boolean }
        | { type: "delete"; userId: string }
    ) => {
      if (action.type === "delete") {
        return state.filter((u) => u.user_id !== action.userId);
      }
      return state.map((u) =>
        u.user_id === action.userId ? { ...u, is_active: action.isActive } : u
      );
    }
  );

  // Organize accounts into a clean Tree structure
  const councilAdmins = useMemo(
    () => optimisticUsers.filter((u) => u.role === "super_admin"),
    [optimisticUsers]
  );

  const teamBranches = useMemo(() => {
    const map = new Map<
      string,
      {
        teamId: string;
        teamName: string;
        users: Array<{ user: AdminUserRow; membership: MembershipPermissionInput }>;
      }
    >();

    for (const user of optimisticUsers) {
      if (user.role !== "team_admin") continue;
      for (const m of user.admin_team_memberships) {
        const teamObj = Array.isArray(m.teams) ? m.teams[0] : m.teams;
        const name =
          teamObj?.name ??
          teams.find((t) => t.id === m.team_id)?.name ??
          "Assigned Team";
        const bucket = map.get(m.team_id) ?? {
          teamId: m.team_id,
          teamName: name,
          users: [],
        };
        bucket.users.push({ user, membership: m });
        map.set(m.team_id, bucket);
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.teamName.localeCompare(b.teamName)
    );
  }, [optimisticUsers, teams]);

  const unassignedTeamAdmins = useMemo(
    () =>
      optimisticUsers.filter(
        (u) => u.role === "team_admin" && u.admin_team_memberships.length === 0
      ),
    [optimisticUsers]
  );

  const openCreateDrawer = () => {
    setEditingUser(null);
    setSavePhase("idle");
    setFeedback(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (u: AdminUserRow) => {
    setEditingUser(u);
    setSavePhase("idle");
    setFeedback(null);
    setDrawerOpen(true);
  };

  const handleSaveUser = async (payload: AccessUserSavePayload) => {
    setSavePhase("loading");
    setFeedback(null);
    setRetryAction(null);
    const isEdit = Boolean(payload.user_id);

    try {
      const res = await fetch(
        isEdit ? `/api/admin/users/${payload.user_id}` : "/api/admin/users",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isEdit
              ? {
                  full_name: payload.full_name,
                  role: payload.role,
                  memberships: payload.memberships,
                }
              : payload
          ),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setSavePhase("error");
        setFeedback({
          type: "err",
          text: json.error || "Unable to save access settings.",
        });
        setRetryAction(() => () => handleSaveUser(payload));
        setTimeout(() => setSavePhase("idle"), 1500);
        return;
      }

      setSavePhase("success");
      setFeedback({
        type: "ok",
        text: isEdit
          ? "Permissions updated successfully."
          : "New access account created.",
      });
      setTimeout(() => {
        setSavePhase("idle");
        setDrawerOpen(false);
        setEditingUser(null);
      }, 500);
      router.refresh();
    } catch {
      setSavePhase("error");
      setFeedback({ type: "err", text: "Network error saving account." });
      setRetryAction(() => () => handleSaveUser(payload));
      setTimeout(() => setSavePhase("idle"), 1500);
    }
  };

  const handleToggleActive = (
    u: AdminUserRow,
    origin: ParticleOriginSnapshot | null
  ) => {
    const nextActive = !u.is_active;
    setFeedback(null);
    setRetryAction(null);

    startTransition(async () => {
      applyOptimisticUser({
        type: "toggle",
        userId: u.user_id,
        isActive: nextActive,
      });
      try {
        const res = await fetch(`/api/admin/users/${u.user_id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_active: nextActive }),
        });
        if (!res.ok) {
          setFeedback({
            type: "err",
            text: `Failed to update status for ${u.email}.`,
          });
          setRetryAction(() => async () => handleToggleActive(u, origin));
          return;
        }
        setFeedback({
          type: "ok",
          text: nextActive ? `Enabled ${u.email}.` : `Disabled ${u.email}.`,
        });
        emitCrudParticles("update", origin);
        router.refresh();
      } catch {
        setFeedback({ type: "err", text: `Network error updating ${u.email}.` });
        setRetryAction(() => async () => handleToggleActive(u, origin));
      }
    });
  };

  const handleDeleteUser = (
    u: AdminUserRow,
    origin: ParticleOriginSnapshot | null
  ) => {
    setConfirmDeleteId(null);
    setFeedback(null);
    setRetryAction(null);

    startTransition(async () => {
      applyOptimisticUser({ type: "delete", userId: u.user_id });
      try {
        const res = await fetch(`/api/admin/users/${u.user_id}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          setFeedback({ type: "err", text: `Failed to delete ${u.email}.` });
          setRetryAction(() => async () => handleDeleteUser(u, origin));
          return;
        }
        setFeedback({ type: "ok", text: `Removed access for ${u.email}.` });
        emitCrudParticles("delete", origin);
        router.refresh();
      } catch {
        setFeedback({ type: "err", text: `Network error deleting ${u.email}.` });
        setRetryAction(() => async () => handleDeleteUser(u, origin));
      }
    });
  };

  const renderUserCard = (
    u: AdminUserRow,
    membership?: MembershipPermissionInput
  ) => {
    const isSelf = u.user_id === currentUserId;
    const permTags = membership ? summarizePermissions(membership) : [];
    const isConfirming = confirmDeleteId === `${u.user_id}-${membership?.team_id ?? "root"}`;

    return (
      <CmsAnimatedRow
        key={`${u.user_id}-${membership?.team_id ?? "root"}`}
        id={`${u.user_id}-${membership?.team_id ?? "root"}`}
        className="rounded-xl border border-primary/15 bg-white p-4 transition-colors hover:border-primary/30"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-title text-base text-on-surface">
                {u.full_name}
              </h4>
              {isSelf && (
                <span className="rounded-full bg-[#EFE7DD] px-2 py-0.5 font-label text-[10px] uppercase text-on-surface-muted">
                  You
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-label text-[10px] uppercase ${
                  u.is_active
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-700/20"
                    : "bg-red-50 text-red-800 border border-red-800/20"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    u.is_active ? "bg-emerald-600" : "bg-red-600"
                  }`}
                />
                {u.is_active ? "Active" : "Disabled"}
              </span>
            </div>

            <p className="text-xs text-on-surface-muted break-all">{u.email}</p>

            {permTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {permTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-[#F6F1EA] px-2 py-0.5 text-[10px] font-medium text-on-surface-muted"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {!isSelf && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEditDrawer(u)}
                className="cms-btn-press rounded-lg border border-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={(e) =>
                  handleToggleActive(u, snapshotElementCenter(e.currentTarget))
                }
                className="cms-btn-press rounded-lg border border-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-on-surface-muted hover:bg-[#FAF7F2] hover:text-on-surface cursor-pointer"
              >
                {u.is_active ? "Disable" : "Enable"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setConfirmDeleteId(
                    isConfirming
                      ? null
                      : `${u.user_id}-${membership?.team_id ?? "root"}`
                  )
                }
                className="cms-btn-press rounded-lg border border-red-800/20 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-50 cursor-pointer"
              >
                Delete
              </button>
            </div>
          )}
        </div>

        {isConfirming && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-800/20 bg-red-50/75 px-4 py-3">
            <p className="text-xs font-medium text-red-950">
              Hold to remove access for {u.email}.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-lg border border-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-warm-sand cursor-pointer"
              >
                Cancel
              </button>
              <HoldConfirmButton
                label="Hold to Delete"
                holdingLabel="Keep holding…"
                ariaLabel={`Hold to delete access for ${u.email}`}
                holdDurationMs={1000}
                className="border-red-800/35 bg-red-700 text-white hover:bg-red-800"
                onConfirm={(origin) => handleDeleteUser(u, origin)}
              />
            </div>
          </div>
        )}
      </CmsAnimatedRow>
    );
  };

  return (
    <div className="space-y-6 overflow-x-clip">
      {/* Header */}
      <header className="rounded-2xl border border-primary/15 bg-white/95 p-5 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-2xl sm:text-3xl text-on-surface">
                Access &amp; Permissions
              </h1>
              <span className="inline-flex items-center rounded-full bg-[#EFE7DD] px-2.5 py-0.5 font-label text-xs font-medium text-on-surface tabular-nums">
                {optimisticUsers.length}
              </span>
            </div>
            <p className="mt-1 text-sm text-on-surface-muted max-w-2xl">
              View all current accounts in a structured tree and create Zonal
              Council or team-specific access.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateDrawer}
            className="cms-btn-press inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-5 text-xs font-medium uppercase tracking-wider text-on-primary shadow-xs hover:bg-primary/90 cursor-pointer shrink-0"
          >
            + Create New Access
          </button>
        </div>

        <div className="mt-4">
          <CmsFeedbackBanner
            feedback={feedback}
            onRetry={retryAction}
            onDismiss={() => setFeedback(null)}
          />
        </div>
      </header>

      {/* Clean Tree Directory */}
      <div className="space-y-6">
        {/* Branch 1: Zonal Council (Super Admins) */}
        <section aria-label="Zonal Council accounts" className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
            <h2 className="font-display text-xl text-on-surface">
              Zonal Council
            </h2>
            <span className="rounded-full bg-[#EFE7DD] px-2 py-0.5 font-label text-[10px] uppercase text-on-surface-muted">
              Full Access · {councilAdmins.length}
            </span>
          </div>

          <div className="relative pl-4 sm:pl-6 space-y-2.5 before:content-[''] before:absolute before:left-1.5 sm:before:left-2.5 before:top-0 before:bottom-3 before:w-[2px] before:bg-[#DFCBB8]">
            {councilAdmins.length === 0 ? (
              <p className="text-xs text-on-surface-muted py-2">
                No Zonal Council accounts configured yet.
              </p>
            ) : (
              <AnimatePresence initial={false}>
                {councilAdmins.map((u) => renderUserCard(u))}
              </AnimatePresence>
            )}
          </div>
        </section>

        {/* Branch 2: Specific Ministry / Team Admins */}
        <section aria-label="Ministry and Team accounts" className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#A77C5B]" />
            <h2 className="font-display text-xl text-on-surface">
              Ministry &amp; Team Access
            </h2>
            <span className="rounded-full bg-[#F6F1EA] px-2 py-0.5 font-label text-[10px] uppercase text-on-surface-muted">
              {teamBranches.length} teams
            </span>
          </div>

          {teamBranches.length === 0 && unassignedTeamAdmins.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-primary/25 bg-white/85 p-10 text-center">
              <p className="font-display text-lg text-on-surface">
                No team-specific accounts yet
              </p>
              <p className="mt-1 text-sm text-on-surface-muted">
                Create scoped logins for Campus, Intercession, Music, or any
                other ministry team.
              </p>
              <button
                type="button"
                onClick={openCreateDrawer}
                className="cms-btn-press mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-xs font-medium uppercase tracking-wider text-on-primary hover:bg-primary/90 cursor-pointer"
              >
                + Create New Access
              </button>
            </div>
          ) : (
            <div className="relative pl-4 sm:pl-6 space-y-5 before:content-[''] before:absolute before:left-1.5 sm:before:left-2.5 before:top-0 before:bottom-3 before:w-[2px] before:bg-[#DFCBB8]">
              {teamBranches.map((branch) => (
                <div key={branch.teamId} className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-[2px] w-3 -ml-4 sm:-ml-6 bg-[#DFCBB8]" />
                    <h3 className="font-title text-base font-medium text-on-surface">
                      {branch.teamName}
                    </h3>
                    <span className="rounded-full bg-[#F6F1EA] px-2 py-0.5 font-label text-[10px] text-on-surface-muted tabular-nums">
                      {branch.users.length}
                    </span>
                  </div>
                  <div className="pl-3 sm:pl-5 space-y-2.5 border-l border-[#E9E0D7]">
                    <AnimatePresence initial={false}>
                      {branch.users.map(({ user, membership }) =>
                        renderUserCard(user, membership)
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              ))}

              {unassignedTeamAdmins.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-[2px] w-3 -ml-4 sm:-ml-6 bg-[#DFCBB8]" />
                    <h3 className="font-title text-base font-medium text-amber-900">
                      Unassigned Accounts
                    </h3>
                  </div>
                  <div className="pl-3 sm:pl-5 space-y-2.5 border-l border-amber-300/60">
                    <AnimatePresence initial={false}>
                      {unassignedTeamAdmins.map((u) => renderUserCard(u))}
                    </AnimatePresence>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Create / Edit Slide-Over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <AccessUserDrawer
            key={editingUser?.user_id ?? "create-access"}
            editingUser={editingUser}
            teams={teams}
            savePhase={savePhase}
            onClose={() => {
              setDrawerOpen(false);
              setEditingUser(null);
            }}
            onSave={handleSaveUser}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
