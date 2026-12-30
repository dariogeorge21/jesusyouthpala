"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  cleanupOrphanedMediaAction,
  deleteTeamGroupAction,
  deleteTeamMemberAction,
  upsertTeamGroupAction,
  upsertTeamMemberAction,
} from "@/app/(admin)/actions";
import {
  CmsFeedbackBanner,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import { applyScopedOrderMutation } from "@/lib/cms/ordering";
import {
  GroupDrawerForm,
  type GroupFormValues,
} from "@/components/admin/team-members/GroupDrawerForm";
import { GroupsDirectoryTab } from "@/components/admin/team-members/GroupsDirectoryTab";
import {
  MemberDrawerForm,
  type MemberFormValues,
} from "@/components/admin/team-members/MemberDrawerForm";
import { MembersDirectoryTab } from "@/components/admin/team-members/MembersDirectoryTab";
import { MinistryTreeDirectory } from "@/components/admin/team-members/MinistryTreeDirectory";
import {
  ConfirmDeleteDialog,
  SlideOverDrawer,
  TIER_BADGE_STYLES,
  TIER_LABELS,
} from "@/components/admin/team-members/TeamManagementPrimitives";
import { buildWhatsAppHref } from "@/lib/cms/adapters";
import type {
  TeamGroupRecord,
  TeamMemberRecord,
  TeamRecord,
} from "@/lib/cms/types";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

type ActiveTab = "tree" | "members" | "groups";

export function TeamMembersManager({
  teams,
  initialGroups,
  initialMembers,
  canManageGroups,
  canManageMembers,
}: {
  teams: Pick<TeamRecord, "id" | "name" | "slug" | "team_type">[];
  initialGroups: TeamGroupRecord[];
  initialMembers: TeamMemberRecord[];
  canManageGroups: boolean;
  canManageMembers: boolean;
}) {
  const router = useRouter();
  const { prefersReducedMotion } = useMotionPrefs();
  const selectableTeams = useMemo(
    () =>
      teams.filter(
        (t) =>
          t.team_type !== "council" &&
          t.slug !== "zonal-council" &&
          !t.name.toLowerCase().includes("zonal council")
      ),
    [teams]
  );
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [activeTab, setActiveTab] = useState<ActiveTab>("tree");
  const [defaultMemberGroupId, setDefaultMemberGroupId] = useState("");

  // Drawers & Dialogs
  const [groupDrawerOpen, setGroupDrawerOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<TeamGroupRecord | null>(
    null
  );
  const [memberDrawerOpen, setMemberDrawerOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberRecord | null>(
    null
  );
  const [viewingMember, setViewingMember] = useState<TeamMemberRecord | null>(
    null
  );

  const [deletingGroup, setDeletingGroup] = useState<TeamGroupRecord | null>(
    null
  );
  const [deletingMember, setDeletingMember] = useState<TeamMemberRecord | null>(
    null
  );

  const [saving, setSaving] = useState(false);
  const [deletingPending, setDeletingPending] = useState(false);
  const [, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [retryAction, setRetryAction] = useState<(() => Promise<void>) | null>(
    null
  );

  const [optimisticGroups, applyOptimisticGroup] = useOptimistic(
    initialGroups,
    (
      state: TeamGroupRecord[],
      action:
        | { type: "upsert"; group: TeamGroupRecord }
        | { type: "delete"; id: string }
    ) => {
      if (action.type === "delete") {
        const target = state.find((g) => g.id === action.id);
        if (!target) return state;
        return applyScopedOrderMutation(
          state,
          (g) => g.team_id === target.team_id,
          { type: "delete", id: action.id }
        );
      }
      return applyScopedOrderMutation(
        state,
        (g) => g.team_id === action.group.team_id,
        {
          type: "upsert",
          item: action.group,
          requestedOrder: action.group.display_order,
        }
      );
    }
  );

  const [optimisticMembers, applyOptimisticMember] = useOptimistic(
    initialMembers,
    (
      state: TeamMemberRecord[],
      action:
        | { type: "upsert"; member: TeamMemberRecord }
        | { type: "delete"; id: string }
    ) => {
      if (action.type === "delete") {
        const target = state.find((m) => m.id === action.id);
        if (!target) return state;
        return applyScopedOrderMutation(
          state,
          (m) =>
            m.team_id === target.team_id &&
            (m.group_id ?? null) === (target.group_id ?? null),
          { type: "delete", id: action.id }
        );
      }
      return applyScopedOrderMutation(
        state,
        (m) =>
          m.team_id === action.member.team_id &&
          (m.group_id ?? null) === (action.member.group_id ?? null),
        {
          type: "upsert",
          item: action.member,
          requestedOrder: action.member.display_order,
        }
      );
    }
  );

  const teamGroups = useMemo(
    () => optimisticGroups.filter((g) => g.team_id === selectedTeamId),
    [optimisticGroups, selectedTeamId]
  );

  const teamMembers = useMemo(
    () => optimisticMembers.filter((m) => m.team_id === selectedTeamId),
    [optimisticMembers, selectedTeamId]
  );

  const uniqueAreasCount = useMemo(() => {
    const areas = new Set<string>();
    for (const g of teamGroups) {
      if (g.area.trim()) areas.add(g.area.trim().toLowerCase());
    }
    return areas.size;
  }, [teamGroups]);

  const activeTeamName =
    selectableTeams.find((t) => t.id === selectedTeamId)?.name ?? null;

  const handleSaveGroup = async (values: GroupFormValues) => {
    setSaving(true);
    setFeedback(null);
    setRetryAction(null);
    const wasEditing = Boolean(values.id);

    const payload = {
      id: values.id,
      team_id: selectedTeamId,
      display_order: values.display_order,
      name: values.name,
      area: values.area,
      is_active: values.is_active,
    };

    const optimisticRow: TeamGroupRecord = {
      id: values.id ?? `opt-grp-${values.display_order}`,
      team_id: selectedTeamId,
      display_order: values.display_order,
      name: values.name,
      area: values.area,
      members_count: 0,
      is_active: values.is_active,
    };

    startTransition(async () => {
      applyOptimisticGroup({ type: "upsert", group: optimisticRow });
      const res = await upsertTeamGroupAction(payload);
      setSaving(false);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => handleSaveGroup(values));
        return;
      }

      setGroupDrawerOpen(false);
      setEditingGroup(null);
      setFeedback({
        type: "ok",
        text: wasEditing ? "Group updated." : "Group created.",
        subtitle: `${values.name} · ${values.area}`,
      });
      router.refresh();
    });
  };

  const handleConfirmDeleteGroup = async () => {
    if (!deletingGroup || deletingPending) return;
    const target = deletingGroup;
    setDeletingPending(true);
    setFeedback(null);
    setRetryAction(null);

    startTransition(async () => {
      applyOptimisticGroup({ type: "delete", id: target.id });
      const res = await deleteTeamGroupAction(target.id);
      setDeletingPending(false);
      setDeletingGroup(null);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => handleConfirmDeleteGroup());
        return;
      }
      setFeedback({
        type: "ok",
        text: `Deleted group "${target.name}".`,
        subtitle: target.area,
      });
      router.refresh();
    });
  };

  const handleSaveMember = async (values: MemberFormValues) => {
    setSaving(true);
    setFeedback(null);
    setRetryAction(null);
    const wasEditing = Boolean(values.id);

    const payload = {
      id: values.id,
      team_id: selectedTeamId,
      group_id: values.group_id,
      member_tier: values.member_tier,
      role_label: values.role_label,
      full_name: values.full_name,
      phone_display: values.phone_display,
      photo_asset_id: values.photo_asset_id,
      note: values.note,
      display_order: values.display_order,
      is_active: values.is_active,
    };

    const optimisticRow: TeamMemberRecord = {
      id: values.id ?? `opt-mem-${values.display_order}`,
      team_id: selectedTeamId,
      group_id: values.group_id,
      member_tier: values.member_tier,
      role_label: values.role_label,
      full_name: values.full_name,
      initials:
        values.full_name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() ?? "")
          .join("") || "JY",
      phone_display: values.phone_display,
      photo_asset_id: values.photo_asset_id,
      photo_url: values.photo_url,
      note: values.note,
      display_order: values.display_order,
      is_active: values.is_active,
    };

    startTransition(async () => {
      applyOptimisticMember({ type: "upsert", member: optimisticRow });
      const res = await upsertTeamMemberAction(payload);
      setSaving(false);
      if (!res.ok) {
        if (values.uploadedJustNowId) {
          await cleanupOrphanedMediaAction(values.uploadedJustNowId);
        }
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => handleSaveMember(values));
        return;
      }

      setMemberDrawerOpen(false);
      setEditingMember(null);
      setFeedback({
        type: "ok",
        text: wasEditing ? "Member updated." : "Member added.",
        subtitle: `${values.full_name} · ${values.role_label}`,
      });
      router.refresh();
    });
  };

  const handleConfirmDeleteMember = async () => {
    if (!deletingMember || deletingPending) return;
    const target = deletingMember;
    setDeletingPending(true);
    setFeedback(null);
    setRetryAction(null);

    startTransition(async () => {
      applyOptimisticMember({ type: "delete", id: target.id });
      const res = await deleteTeamMemberAction(target.id);
      setDeletingPending(false);
      setDeletingMember(null);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        setRetryAction(() => () => handleConfirmDeleteMember());
        return;
      }
      if (viewingMember?.id === target.id) setViewingMember(null);
      setFeedback({
        type: "ok",
        text: `Removed "${target.full_name}".`,
      });
      router.refresh();
    });
  };

  const viewingGroup = viewingMember?.group_id
    ? teamGroups.find((g) => g.id === viewingMember.group_id) ?? null
    : null;

  return (
    <div className="space-y-6 text-[#28241F]">
      <CmsFeedbackBanner
        feedback={feedback}
        onRetry={retryAction}
        onDismiss={() => setFeedback(null)}
      />

      {/* Page Header */}
      <header className="rounded-xl border border-[#E9E0D7] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(40,36,31,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-[#28241F]">
              Team Management
            </h1>
            <p className="text-sm text-[#6E655D]">
              {activeTeamName ? (
                <>
                  Organize ministry groups, coordinators, and directory members
                  for{" "}
                  <span className="font-medium text-[#28241F]">
                    {activeTeamName}
                  </span>
                  .
                </>
              ) : (
                "Select a ministry to view and manage its groups and members."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {selectableTeams.length > 0 && (
              <select
                value={selectedTeamId}
                onChange={(e) => {
                  setSelectedTeamId(e.target.value);
                  setViewingMember(null);
                  setGroupDrawerOpen(false);
                  setMemberDrawerOpen(false);
                }}
                aria-label="Select ministry"
                className="h-9 rounded-lg border border-[#E9E0D7] bg-[#FAF8F5] px-3 text-xs font-medium text-[#28241F] focus:border-[#704B35] focus:outline-none"
              >
                <option value="">Select a ministry…</option>
                {selectableTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Compact Overview Statistics */}
        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[#E9E0D7] pt-4">
          <div className="rounded-lg border border-[#E9E0D7] bg-[#FAF8F5] px-4 py-3">
            <p className="text-xs font-medium text-[#6E655D]">Total Groups</p>
            <p className="mt-1 text-xl font-semibold text-[#28241F] tabular-nums">
              {teamGroups.length}
            </p>
          </div>
          <div className="rounded-lg border border-[#E9E0D7] bg-[#FAF8F5] px-4 py-3">
            <p className="text-xs font-medium text-[#6E655D]">Total Members</p>
            <p className="mt-1 text-xl font-semibold text-[#28241F] tabular-nums">
              {teamMembers.length}
            </p>
          </div>
          <div className="rounded-lg border border-[#E9E0D7] bg-[#FAF8F5] px-4 py-3">
            <p className="text-xs font-medium text-[#6E655D]">Areas</p>
            <p className="mt-1 text-xl font-semibold text-[#28241F] tabular-nums">
              {uniqueAreasCount}
            </p>
          </div>
        </div>
      </header>

      {/* Main Navigation Tabs or Select Ministry Prompt */}
      {!selectedTeamId ? (
        <div className="rounded-xl border border-dashed border-[#DFCBB8] bg-white px-6 py-12 text-center space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#28241F]">
              Select a ministry to manage
            </h2>
            <p className="text-xs text-[#6E655D]">
              Choose a ministry first to view or add sub-teams, groups, and
              members.
            </p>
          </div>
          <div className="flex justify-center">
            <select
              value={selectedTeamId}
              onChange={(e) => {
                setSelectedTeamId(e.target.value);
                setViewingMember(null);
              }}
              aria-label="Choose a ministry"
              className="h-10 min-w-[240px] rounded-lg border border-[#E9E0D7] bg-[#FAF8F5] px-3.5 text-sm font-medium text-[#28241F] focus:border-[#704B35] focus:outline-none"
            >
              <option value="">Select a ministry…</option>
              {selectableTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Team management sections"
          className="inline-flex flex-wrap gap-1 rounded-lg border border-[#E9E0D7] bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tree"}
            onClick={() => setActiveTab("tree")}
            className={`relative rounded-md px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === "tree"
                ? "text-white"
                : "text-[#6E655D] hover:text-[#28241F]"
            }`}
          >
            {activeTab === "tree" && (
              <motion.span
                layoutId="team-members-tab-pill"
                transition={{
                  type: "spring",
                  stiffness: prefersReducedMotion ? 1000 : 500,
                  damping: prefersReducedMotion ? 100 : 34,
                }}
                className="absolute inset-0 rounded-md bg-[#704B35]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">Hierarchy Tree</span>
          </button>
          {(canManageMembers || canManageGroups) && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "members"}
              onClick={() => setActiveTab("members")}
              className={`relative rounded-md px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "members"
                  ? "text-white"
                  : "text-[#6E655D] hover:text-[#28241F]"
              }`}
            >
              {activeTab === "members" && (
                <motion.span
                  layoutId="team-members-tab-pill"
                  transition={{
                    type: "spring",
                    stiffness: prefersReducedMotion ? 1000 : 500,
                    damping: prefersReducedMotion ? 100 : 34,
                  }}
                  className="absolute inset-0 rounded-md bg-[#704B35]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">
                Members Table ({teamMembers.length})
              </span>
            </button>
          )}
          {canManageGroups && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "groups"}
              onClick={() => setActiveTab("groups")}
              className={`relative rounded-md px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "groups"
                  ? "text-white"
                  : "text-[#6E655D] hover:text-[#28241F]"
              }`}
            >
              {activeTab === "groups" && (
                <motion.span
                  layoutId="team-members-tab-pill"
                  transition={{
                    type: "spring",
                    stiffness: prefersReducedMotion ? 1000 : 500,
                    damping: prefersReducedMotion ? 100 : 34,
                  }}
                  className="absolute inset-0 rounded-md bg-[#704B35]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">
                Groups Table ({teamGroups.length})
              </span>
            </button>
          )}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${selectedTeamId}-${activeTab}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.16,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {activeTab === "tree" ? (
              <MinistryTreeDirectory
                teamName={activeTeamName ?? "Selected Ministry"}
                groups={teamGroups}
                members={teamMembers}
                canManageGroups={canManageGroups}
                canManageMembers={canManageMembers}
                onAddGroup={() => {
                  setEditingGroup(null);
                  setGroupDrawerOpen(true);
                }}
                onEditGroup={(grp) => {
                  setEditingGroup(grp);
                  setGroupDrawerOpen(true);
                }}
                onDeleteGroup={(grp) => setDeletingGroup(grp)}
                onAddMember={(defaultGroupId = "") => {
                  setEditingMember(null);
                  setDefaultMemberGroupId(defaultGroupId);
                  setMemberDrawerOpen(true);
                }}
                onEditMember={(m) => {
                  setEditingMember(m);
                  setDefaultMemberGroupId(m.group_id ?? "");
                  setMemberDrawerOpen(true);
                }}
                onDeleteMember={(m) => setDeletingMember(m)}
                onViewMember={(m) => setViewingMember(m)}
              />
            ) : activeTab === "groups" && canManageGroups ? (
              <GroupsDirectoryTab
                groups={teamGroups}
                members={teamMembers}
                canManageGroups={canManageGroups}
                onAddGroup={() => {
                  setEditingGroup(null);
                  setGroupDrawerOpen(true);
                }}
                onEditGroup={(grp) => {
                  setEditingGroup(grp);
                  setGroupDrawerOpen(true);
                }}
                onDeleteGroup={(grp) => setDeletingGroup(grp)}
              />
            ) : (
              <MembersDirectoryTab
                members={teamMembers}
                groups={teamGroups}
                canManageMembers={canManageMembers || canManageGroups}
                onAddMember={() => {
                  setEditingMember(null);
                  setDefaultMemberGroupId("");
                  setMemberDrawerOpen(true);
                }}
                onEditMember={(m) => {
                  setEditingMember(m);
                  setDefaultMemberGroupId(m.group_id ?? "");
                  setMemberDrawerOpen(true);
                }}
                onDeleteMember={(m) => setDeletingMember(m)}
                onViewMember={(m) => setViewingMember(m)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      )}

      {/* Right-Side Create/Edit Group Drawer */}
      <GroupDrawerForm
        open={groupDrawerOpen}
        editingGroup={editingGroup}
        defaultOrder={teamGroups.length + 1}
        saving={saving}
        onClose={() => {
          setGroupDrawerOpen(false);
          setEditingGroup(null);
        }}
        onSubmit={handleSaveGroup}
      />

      {/* Right-Side Create/Edit Member Drawer */}
      <MemberDrawerForm
        open={memberDrawerOpen}
        editingMember={editingMember}
        defaultGroupId={defaultMemberGroupId}
        teamName={activeTeamName ?? undefined}
        groups={teamGroups}
        defaultOrder={teamMembers.length + 1}
        saving={saving}
        onClose={() => {
          setMemberDrawerOpen(false);
          setEditingMember(null);
        }}
        onSubmit={handleSaveMember}
      />

      {/* Member Detail Slide-Over Drawer (Profile Card) */}
      <SlideOverDrawer
        open={Boolean(viewingMember)}
        title={viewingMember?.full_name ?? "Member Details"}
        subtitle={
          viewingGroup
            ? `${activeTeamName ?? "Team"} · ${viewingGroup.name}`
            : (activeTeamName ?? "Team Member")
        }
        onClose={() => setViewingMember(null)}
        widthClass="sm:max-w-[460px]"
        footer={
          viewingMember ? (
            <>
              <button
                type="button"
                onClick={() => setViewingMember(null)}
                className="rounded-lg border border-[#E9E0D7] bg-white px-4 py-2 text-sm font-medium text-[#28241F] hover:bg-[#F6F2ED] cursor-pointer"
              >
                Close
              </button>
              {(canManageMembers || canManageGroups) && (
                <button
                  type="button"
                  onClick={() => {
                    const m = viewingMember;
                    setViewingMember(null);
                    setEditingMember(m);
                    setMemberDrawerOpen(true);
                  }}
                  className="rounded-lg bg-[#704B35] px-4 py-2 text-sm font-medium text-white hover:bg-[#5E3E2B] cursor-pointer"
                >
                  Edit Member
                </button>
              )}
            </>
          ) : undefined
        }
      >
        {viewingMember && (
          <div className="space-y-5">
            {/* Profile Card Hero */}
            <div className="overflow-hidden rounded-2xl border border-[#E9E0D7] bg-white shadow-[0_1px_3px_rgba(40,36,31,0.06)]">
              {viewingMember.photo_url ? (
                <div className="relative h-60 w-full bg-[#F6F2ED]">
                  <Image
                    src={viewingMember.photo_url}
                    alt={viewingMember.full_name}
                    fill
                    sizes="460px"
                    className="object-cover object-top"
                  />
                </div>
              ) : (
                <div className="flex h-36 w-full items-center justify-center bg-[#FAF8F5] border-b border-[#E9E0D7]">
                  <span className="inline-flex h-20 w-20 items-center justify-center rounded-full border border-[#DFCBB8] bg-white text-2xl font-semibold text-[#704B35] shadow-xs">
                    {viewingMember.initials}
                  </span>
                </div>
              )}

              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold text-[#28241F] leading-snug">
                      {viewingMember.full_name}
                    </h3>
                    <p className="text-xs text-[#6E655D] mt-0.5">
                      {activeTeamName ?? "Ministry Team"}
                      {viewingGroup ? ` · ${viewingGroup.name}` : ""}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium shrink-0 ${
                      viewingMember.is_active
                        ? "border-emerald-700/25 bg-emerald-50 text-emerald-900"
                        : "border-[#E9E0D7] bg-[#F6F2ED] text-[#6E655D]"
                    }`}
                  >
                    {viewingMember.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium ${
                      TIER_BADGE_STYLES[viewingMember.member_tier] ??
                      TIER_BADGE_STYLES.member
                    }`}
                  >
                    {TIER_LABELS[viewingMember.member_tier] ??
                      viewingMember.member_tier}
                  </span>
                  {viewingMember.role_label.trim().toLowerCase() !==
                    (
                      TIER_LABELS[viewingMember.member_tier] ??
                      viewingMember.member_tier
                    )
                      .trim()
                      .toLowerCase() && (
                    <span className="text-xs text-[#5C544D]">
                      {viewingMember.role_label}
                    </span>
                  )}
                </div>

                {(() => {
                  const whatsappUrl = buildWhatsAppHref(
                    viewingMember.phone_display
                  );
                  if (!viewingMember.phone_display && !whatsappUrl) return null;
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#E9E0D7]">
                      {viewingMember.phone_display && (
                        <a
                          href={`tel:${viewingMember.phone_display.replace(/\s+/g, "")}`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E9E0D7] bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-[#28241F] hover:bg-[#F6F2ED] transition-colors"
                        >
                          Call {viewingMember.phone_display}
                        </a>
                      )}
                      {whatsappUrl && (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-700/25 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900 hover:bg-emerald-100 transition-colors"
                        >
                          WhatsApp Chat ↗
                        </a>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Metadata Details */}
            <dl className="divide-y divide-[#E9E0D7] rounded-xl border border-[#E9E0D7] bg-[#FAF8F5] text-sm">
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-[#6E655D]">Ministry</dt>
                <dd className="font-medium text-[#28241F] text-right">
                  {activeTeamName ?? "Ministry Team"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-[#6E655D]">Group / Sub-team</dt>
                <dd className="font-medium text-[#28241F] text-right">
                  {viewingGroup
                    ? `${viewingGroup.name} (${viewingGroup.area})`
                    : "Team-wide"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-[#6E655D]">Phone</dt>
                <dd className="font-medium text-[#28241F] tabular-nums text-right">
                  {viewingMember.phone_display || "Not provided"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-[#6E655D]">Display Order</dt>
                <dd className="font-medium text-[#28241F] tabular-nums text-right">
                  #{String(viewingMember.display_order).padStart(2, "0")}
                </dd>
              </div>
            </dl>

            {viewingMember.note && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-medium text-[#6E655D]">Note</h4>
                <p className="rounded-xl border border-[#E9E0D7] bg-white p-3.5 text-sm text-[#28241F] leading-relaxed">
                  {viewingMember.note}
                </p>
              </div>
            )}
          </div>
        )}
      </SlideOverDrawer>

      {/* Delete Group AlertDialog */}
      <ConfirmDeleteDialog
        open={Boolean(deletingGroup)}
        title={`Delete group "${deletingGroup?.name ?? ""}"?`}
        description="Members currently assigned to this group will remain in your team directory under Parent Team. This action cannot be undone."
        confirmLabel="Delete Group"
        pending={deletingPending}
        onCancel={() => {
          if (!deletingPending) setDeletingGroup(null);
        }}
        onConfirm={handleConfirmDeleteGroup}
      />

      {/* Delete Member AlertDialog */}
      <ConfirmDeleteDialog
        open={Boolean(deletingMember)}
        title={`Remove "${deletingMember?.full_name ?? ""}"?`}
        description="This member will be permanently removed from this team directory."
        confirmLabel="Remove Member"
        pending={deletingPending}
        onCancel={() => {
          if (!deletingPending) setDeletingMember(null);
        }}
        onConfirm={handleConfirmDeleteMember}
      />
    </div>
  );
}
