"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { buildWhatsAppHref } from "@/lib/cms/adapters";
import type {
  TeamGroupRecord,
  TeamMemberRecord,
  TeamMemberTier,
} from "@/lib/cms/types";
import {
  RowActionsMenu,
  TIER_BADGE_STYLES,
  TIER_LABELS,
} from "./TeamManagementPrimitives";

const TIER_SORT_WEIGHT: Record<TeamMemberTier, number> = {
  leader: 0,
  coordinator: 1,
  assistant_coordinator: 2,
  core_team_coordinator: 3,
  core_team_asst_coordinator: 4,
  core_member: 5,
  responsible: 6,
  elder: 7,
  chaplain: 8,
  animator: 9,
  member: 10,
};

function sortMembersByHierarchy(list: TeamMemberRecord[]): TeamMemberRecord[] {
  return [...list].sort((a, b) => {
    const tierDiff =
      (TIER_SORT_WEIGHT[a.member_tier] ?? 9) -
      (TIER_SORT_WEIGHT[b.member_tier] ?? 9);
    if (tierDiff !== 0) return tierDiff;
    return a.display_order - b.display_order;
  });
}

function isCoreOrLeaderTier(tier: TeamMemberTier): boolean {
  return tier !== "member";
}

function TreeMemberRow({
  member,
  canManageMembers,
  onViewMember,
  onEditMember,
  onDeleteMember,
}: {
  member: TeamMemberRecord;
  canManageMembers: boolean;
  onViewMember: (m: TeamMemberRecord) => void;
  onEditMember: (m: TeamMemberRecord) => void;
  onDeleteMember: (m: TeamMemberRecord) => void;
}) {
  const tierLabel = TIER_LABELS[member.member_tier] ?? member.member_tier;
  const tierStyle =
    TIER_BADGE_STYLES[member.member_tier] ?? TIER_BADGE_STYLES.member;
  const isPending = member.id.startsWith("opt-");

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E9E0D7] bg-white px-3.5 py-2.5 hover:border-[#DFCBB8] hover:bg-[#FAF8F5] transition-colors ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {member.photo_url ? (
          <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#E9E0D7] bg-[#F6F2ED]">
            <Image
              src={member.photo_url}
              alt={member.full_name}
              fill
              sizes="32px"
              className="object-cover"
            />
          </div>
        ) : (
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E9E0D7] bg-[#F6F2ED] text-[11px] font-semibold text-[#704B35]">
            {member.initials}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onViewMember(member)}
              className="text-sm font-medium text-[#28241F] hover:text-[#704B35] hover:underline underline-offset-2 truncate text-left cursor-pointer"
            >
              {member.full_name}
            </button>
            <span
              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${tierStyle}`}
            >
              {tierLabel}
            </span>
            {member.role_label.trim().toLowerCase() !==
              tierLabel.trim().toLowerCase() && (
              <span className="text-xs text-[#6E655D] truncate">
                {member.role_label}
              </span>
            )}
            {!member.is_active && (
              <span className="rounded bg-[#F6F2ED] border border-[#E9E0D7] px-1.5 py-0.5 text-[10px] font-medium text-[#6E655D]">
                Inactive
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {member.phone_display && (
          <span className="hidden sm:inline text-xs text-[#5C544D] tabular-nums">
            {member.phone_display}
          </span>
        )}

        {(() => {
          const whatsappUrl = buildWhatsAppHref(member.phone_display);
          return whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={`Message ${member.full_name} on WhatsApp`}
              className="inline-flex h-7 items-center rounded-md border border-emerald-700/25 bg-emerald-50 px-2 text-[11px] font-medium text-emerald-900 hover:bg-emerald-100 transition-colors"
            >
              WhatsApp ↗
            </a>
          ) : null;
        })()}

        <RowActionsMenu
          ariaLabel={`Actions for ${member.full_name}`}
          items={[
            { label: "View Details", onClick: () => onViewMember(member) },
            ...(canManageMembers
              ? [
                  { label: "Edit Member", onClick: () => onEditMember(member) },
                  ...(!member.id.startsWith("team-coord-")
                    ? [
                        {
                          label: "Delete Member",
                          tone: "danger" as const,
                          onClick: () => onDeleteMember(member),
                        },
                      ]
                    : []),
                ]
              : []),
          ]}
        />
      </div>
    </div>
  );
}

export function MinistryTreeDirectory({
  teamName,
  groups,
  members,
  canManageGroups,
  canManageMembers,
  onAddGroup,
  onEditGroup,
  onDeleteGroup,
  onAddMember,
  onEditMember,
  onDeleteMember,
  onViewMember,
}: {
  teamName: string;
  groups: TeamGroupRecord[];
  members: TeamMemberRecord[];
  canManageGroups: boolean;
  canManageMembers: boolean;
  onAddGroup: () => void;
  onEditGroup: (group: TeamGroupRecord) => void;
  onDeleteGroup: (group: TeamGroupRecord) => void;
  onAddMember: (defaultGroupId?: string) => void;
  onEditMember: (member: TeamMemberRecord) => void;
  onDeleteMember: (member: TeamMemberRecord) => void;
  onViewMember: (member: TeamMemberRecord) => void;
}) {
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const [parentExpanded, setParentExpanded] = useState(true);
  const [collapsedGroupIds, setCollapsedGroupIds] = useState<Set<string>>(
    () => new Set()
  );

  const normalizedSearch = search.trim().toLowerCase();

  const parentMembers = useMemo(
    () =>
      sortMembersByHierarchy(
        members.filter((m) => {
          if (m.group_id) return false;
          if (tierFilter !== "all" && m.member_tier !== tierFilter) return false;
          if (!normalizedSearch) return true;
          return (
            m.full_name.toLowerCase().includes(normalizedSearch) ||
            (m.phone_display ?? "").toLowerCase().includes(normalizedSearch) ||
            m.role_label.toLowerCase().includes(normalizedSearch)
          );
        })
      ),
    [members, normalizedSearch, tierFilter]
  );

  const groupBranches = useMemo(() => {
    return groups
      .map((group) => {
        const groupMatchesQuery =
          !normalizedSearch ||
          group.name.toLowerCase().includes(normalizedSearch) ||
          group.area.toLowerCase().includes(normalizedSearch);

        const rawMembers = members.filter((m) => m.group_id === group.id);
        const filteredMembers = sortMembersByHierarchy(
          rawMembers.filter((m) => {
            if (tierFilter !== "all" && m.member_tier !== tierFilter) {
              return false;
            }
            if (!normalizedSearch) return true;
            return (
              groupMatchesQuery ||
              m.full_name.toLowerCase().includes(normalizedSearch) ||
              (m.phone_display ?? "").toLowerCase().includes(normalizedSearch) ||
              m.role_label.toLowerCase().includes(normalizedSearch)
            );
          })
        );

        const coreAndLeaders = filteredMembers.filter((m) =>
          isCoreOrLeaderTier(m.member_tier)
        );
        const regularMembers = filteredMembers.filter(
          (m) => !isCoreOrLeaderTier(m.member_tier)
        );

        return {
          group,
          totalCount: rawMembers.length,
          filteredCount: filteredMembers.length,
          coreAndLeaders,
          regularMembers,
          visible:
            !normalizedSearch && tierFilter === "all"
              ? true
              : groupMatchesQuery || filteredMembers.length > 0,
        };
      })
      .filter((branch) => branch.visible);
  }, [groups, members, normalizedSearch, tierFilter]);

  const toggleGroup = (id: string) => {
    setCollapsedGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    setParentExpanded(true);
    setCollapsedGroupIds(new Set());
  };

  const collapseAll = () => {
    setParentExpanded(false);
    setCollapsedGroupIds(new Set(groups.map((g) => g.id)));
  };

  const canModifyMembers = canManageMembers || canManageGroups;

  return (
    <div className="space-y-4">
      {/* Tree Search & Controls Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-[#E9E0D7] bg-white p-3.5">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search members, colleges, parishes, or phone…"
            aria-label="Search ministry tree"
            className="h-9 flex-1 w-full sm:w-auto min-w-0 sm:min-w-[210px] sm:max-w-sm rounded-lg border border-[#E9E0D7] bg-[#FAF8F5] px-3 text-sm text-[#28241F] placeholder:text-[#9A9086] focus:border-[#704B35] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
          />

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            aria-label="Filter by tier"
            className="h-9 rounded-lg border border-[#E9E0D7] bg-[#FAF8F5] px-2.5 text-xs font-medium text-[#28241F] focus:border-[#704B35] focus:outline-none"
          >
            <option value="all">All Tiers</option>
            <option value="coordinator">Coordinator</option>
            <option value="assistant_coordinator">Asst Coordinator</option>
            <option value="core_team_coordinator">Core Team Coordinator</option>
            <option value="core_team_asst_coordinator">
              Core Team Asst Coordinator
            </option>
            <option value="core_member">Core Team Member</option>
            <option value="member">Member</option>
          </select>

          {(search || tierFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setTierFilter("all");
              }}
              className="h-9 rounded-lg px-2.5 text-xs font-medium text-[#704B35] hover:bg-[#F6F2ED] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="h-8 rounded-lg border border-[#E9E0D7] bg-white px-2.5 text-xs font-medium text-[#5C544D] hover:bg-[#F6F2ED] hover:text-[#28241F] cursor-pointer"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="h-8 rounded-lg border border-[#E9E0D7] bg-white px-2.5 text-xs font-medium text-[#5C544D] hover:bg-[#F6F2ED] hover:text-[#28241F] cursor-pointer"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* LEVEL 0: ROOT NODE — PARENT MINISTRY TEAM & PARENT MEMBERS */}
      <div className="rounded-xl border border-[#DFCBB8] bg-white shadow-[0_1px_2px_rgba(40,36,31,0.04)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E0D7] bg-[#FAF8F5] px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setParentExpanded((prev) => !prev)}
              aria-expanded={parentExpanded}
              aria-label={`Toggle ${teamName} parent members`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E9E0D7] bg-white text-xs text-[#704B35] hover:bg-[#F6F2ED] cursor-pointer"
            >
              {parentExpanded ? "▾" : "▸"}
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#704B35] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  {teamName}
                </span>
                <h2 className="text-base font-semibold text-[#28241F] truncate">
                  {teamName}
                </h2>
                <span className="rounded-full border border-[#E9E0D7] bg-white px-2 py-0.5 text-[11px] font-medium text-[#6E655D] tabular-nums">
                  {parentMembers.length}{" "}
                  {parentMembers.length === 1 ? "member" : "members"}
                </span>
              </div>
              <p className="text-xs text-[#6E655D] mt-0.5">
                Parent-level coordinators, leaders, and parent-level team
                members.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canModifyMembers && (
              <button
                type="button"
                onClick={() => onAddMember("")}
                className="h-8 rounded-lg bg-[#704B35] px-3 text-xs font-medium text-white hover:bg-[#5E3E2B] cursor-pointer transition-colors"
              >
                + Add Members
              </button>
            )}
          </div>
        </div>

        {parentExpanded && (
          <div className="p-4 space-y-2">
            {parentMembers.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#E9E0D7] bg-[#FAF8F5] px-4 py-5 text-center space-y-2">
                <p className="text-xs text-[#6E655D]">
                  No parent-level members in {teamName} match the current filter.
                </p>
                {canModifyMembers && (
                  <button
                    type="button"
                    onClick={() => onAddMember("")}
                    className="rounded-lg border border-[#E9E0D7] bg-white px-3 py-1.5 text-xs font-medium text-[#704B35] hover:bg-[#F6F2ED] cursor-pointer"
                  >
                    + Add Members
                  </button>
                )}
              </div>
            ) : (
              parentMembers.map((m) => (
                <TreeMemberRow
                  key={m.id}
                  member={m}
                  canManageMembers={canModifyMembers}
                  onViewMember={onViewMember}
                  onEditMember={onEditMember}
                  onDeleteMember={onDeleteMember}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* LEVEL 1: INDIVIDUAL COLLEGES / CAMPUSES / PARISHES / PRAYER GROUPS */}
      <div className="relative pl-4 sm:pl-7 space-y-4 before:content-[''] before:absolute before:left-1.5 sm:before:left-3 before:top-0 before:bottom-4 before:w-[2px] before:bg-[#DFCBB8]">
        <div className="flex flex-wrap items-center justify-between gap-2 pl-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#704B35]">
              Groups / Colleges / Parishes / Prayer Groups
            </span>
            <span className="rounded-full border border-[#E9E0D7] bg-white px-2 py-0.5 text-[11px] font-medium text-[#6E655D] tabular-nums">
              {groupBranches.length}
            </span>
          </div>

          {canManageGroups && (
            <button
              type="button"
              onClick={onAddGroup}
              className="h-8 rounded-lg bg-[#704B35] px-3 text-xs font-medium text-white hover:bg-[#5E3E2B] cursor-pointer transition-colors"
            >
              + Create Sub Team
            </button>
          )}
        </div>

        {groupBranches.length === 0 ? (
          <div className="relative rounded-xl border border-dashed border-[#DFCBB8] bg-white px-6 py-10 text-center space-y-3">
            <span
              aria-hidden="true"
              className="absolute -left-2.5 sm:-left-4 top-6 h-[2px] w-2.5 sm:w-4 bg-[#DFCBB8]"
            />
            <p className="text-sm font-medium text-[#28241F]">
              {groups.length === 0
                ? `No groups created under ${teamName} yet`
                : "No groups match your search or tier filter"}
            </p>
            <p className="text-xs text-[#6E655D]">
              {groups.length === 0
                ? "Add individual colleges, campuses, parishes, or prayer groups to build sub-teams."
                : "Try clearing the search or filter."}
            </p>
            {groups.length === 0 && canManageGroups && (
              <button
                type="button"
                onClick={onAddGroup}
                className="rounded-lg bg-[#704B35] px-4 py-2 text-xs font-medium text-white hover:bg-[#5E3E2B] cursor-pointer"
              >
                + Add First Group/College/Parish Team
              </button>
            )}
          </div>
        ) : (
          groupBranches.map(
            ({
              group,
              totalCount,
              coreAndLeaders,
              regularMembers,
            }) => {
              const isExpanded = !collapsedGroupIds.has(group.id);
              const isPending = group.id.startsWith("opt-");

              return (
                <div
                  key={group.id}
                  className={`relative rounded-xl border border-[#E9E0D7] bg-white shadow-[0_1px_2px_rgba(40,36,31,0.03)] ${
                    isPending ? "opacity-60" : ""
                  }`}
                >
                  {/* Horizontal branch connector */}
                  <span
                    aria-hidden="true"
                    className="absolute -left-2.5 sm:-left-4 top-6 h-[2px] w-2.5 sm:w-4 bg-[#DFCBB8]"
                  />

                  {/* Group Branch Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#E9E0D7]/80 bg-[#FAF8F5]/70 rounded-t-xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.id)}
                        aria-expanded={isExpanded}
                        aria-label={`Toggle ${group.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E9E0D7] bg-white text-xs text-[#704B35] hover:bg-[#F6F2ED] cursor-pointer shrink-0"
                      >
                        {isExpanded ? "▾" : "▸"}
                      </button>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold text-[#6E655D] tabular-nums">
                            #{String(group.display_order).padStart(2, "0")}
                          </span>
                          <h3 className="text-sm font-semibold text-[#28241F] truncate">
                            {group.name}
                          </h3>
                          <span className="rounded-md border border-[#E9E0D7] bg-white px-2 py-0.5 text-[11px] font-medium text-[#5C544D]">
                            {group.area}
                          </span>
                          <span className="rounded-full bg-[#F3E9E0] px-2 py-0.5 text-[11px] font-medium text-[#704B35] tabular-nums">
                            {totalCount}{" "}
                            {totalCount === 1 ? "member" : "members"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {canModifyMembers && (
                        <button
                          type="button"
                          onClick={() => onAddMember(group.id)}
                          className="h-7 rounded-md border border-[#704B35]/30 bg-white px-2.5 text-xs font-medium text-[#704B35] hover:bg-[#F6F2ED] cursor-pointer transition-colors"
                        >
                          + Add Member
                        </button>
                      )}
                      {canManageGroups && (
                        <RowActionsMenu
                          ariaLabel={`Actions for ${group.name}`}
                          items={[
                            {
                              label: "Edit Group/Team",
                              onClick: () => onEditGroup(group),
                            },
                            {
                              label: "Delete Group/Team",
                              tone: "danger",
                              onClick: () => onDeleteGroup(group),
                            },
                          ]}
                        />
                      )}
                    </div>
                  </div>

                  {/* LEVEL 2: SUB-TEAM / CORE TEAM & GROUP MEMBERS */}
                  {isExpanded && (
                    <div className="p-4 pl-6 sm:pl-8 space-y-4">
                      {coreAndLeaders.length === 0 &&
                      regularMembers.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-[#E9E0D7] bg-[#FAF8F5] px-4 py-4 text-center space-y-2">
                          <p className="text-xs text-[#6E655D]">
                            No sub-team or core team members assigned to{" "}
                            {group.name} yet.
                          </p>
                          {canModifyMembers && (
                            <button
                              type="button"
                              onClick={() => onAddMember(group.id)}
                              className="rounded-lg border border-[#E9E0D7] bg-white px-3 py-1 text-xs font-medium text-[#704B35] hover:bg-[#F6F2ED] cursor-pointer"
                            >
                              + Add Member to {group.name}
                            </button>
                          )}
                        </div>
                      ) : (
                        <>
                          {coreAndLeaders.length > 0 && (
                            <div className="relative pl-4 space-y-2 before:content-[''] before:absolute before:left-0 before:top-1 before:bottom-1 before:w-[2px] before:bg-[#E9E0D7]">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#704B35]">
                                  Core Team &amp; Coordinators
                                </span>
                                <span className="text-[11px] text-[#6E655D] tabular-nums">
                                  ({coreAndLeaders.length})
                                </span>
                              </div>
                              <div className="space-y-2">
                                {coreAndLeaders.map((m) => (
                                  <TreeMemberRow
                                    key={m.id}
                                    member={m}
                                    canManageMembers={canModifyMembers}
                                    onViewMember={onViewMember}
                                    onEditMember={onEditMember}
                                    onDeleteMember={onDeleteMember}
                                  />
                                ))}
                              </div>
                            </div>
                          )}

                          {regularMembers.length > 0 && (
                            <div className="relative pl-4 space-y-2 before:content-[''] before:absolute before:left-0 before:top-1 before:bottom-1 before:w-[2px] before:bg-[#E9E0D7]">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E655D]">
                                  Sub-Team Members
                                </span>
                                <span className="text-[11px] text-[#6E655D] tabular-nums">
                                  ({regularMembers.length})
                                </span>
                              </div>
                              <div className="space-y-2">
                                {regularMembers.map((m) => (
                                  <TreeMemberRow
                                    key={m.id}
                                    member={m}
                                    canManageMembers={canModifyMembers}
                                    onViewMember={onViewMember}
                                    onEditMember={onEditMember}
                                    onDeleteMember={onDeleteMember}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            }
          )
        )}
      </div>
    </div>
  );
}
