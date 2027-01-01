"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { buildWhatsAppHref } from "@/lib/cms/adapters";
import type { TeamGroupRecord, TeamMemberRecord } from "@/lib/cms/types";
import {
  RowActionsMenu,
  TIER_BADGE_STYLES,
  TIER_LABELS,
} from "./TeamManagementPrimitives";

type MemberSortKey = "display_order" | "full_name" | "group" | "member_tier";
const PAGE_SIZE = 10;

export function MembersDirectoryTab({
  members,
  groups,
  canManageMembers,
  onAddMember,
  onEditMember,
  onDeleteMember,
  onViewMember,
}: {
  members: TeamMemberRecord[];
  groups: TeamGroupRecord[];
  canManageMembers: boolean;
  onAddMember: () => void;
  onEditMember: (member: TeamMemberRecord) => void;
  onDeleteMember: (member: TeamMemberRecord) => void;
  onViewMember: (member: TeamMemberRecord) => void;
}) {
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [sortKey, setSortKey] = useState<MemberSortKey>("display_order");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const groupMap = useMemo(
    () => new Map(groups.map((g) => [g.id, g])),
    [groups]
  );

  const roleOptions = useMemo(() => {
    const set = new Set<string>();
    for (const m of members) {
      if (m.role_label.trim()) set.add(m.role_label.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = members.filter((m) => {
      if (groupFilter === "parent" && m.group_id !== null) return false;
      if (
        groupFilter !== "all" &&
        groupFilter !== "parent" &&
        m.group_id !== groupFilter
      ) {
        return false;
      }
      if (tierFilter !== "all" && m.member_tier !== tierFilter) return false;
      if (roleFilter !== "all" && m.role_label.trim() !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        m.full_name.toLowerCase().includes(q) ||
        (m.phone_display ?? "").toLowerCase().includes(q) ||
        m.role_label.toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "display_order") {
        cmp = a.display_order - b.display_order;
      } else if (sortKey === "full_name") {
        cmp = a.full_name.localeCompare(b.full_name);
      } else if (sortKey === "group") {
        const gA = a.group_id ? (groupMap.get(a.group_id)?.name ?? "") : "";
        const gB = b.group_id ? (groupMap.get(b.group_id)?.name ?? "") : "";
        cmp = gA.localeCompare(gB);
      } else {
        cmp = a.member_tier.localeCompare(b.member_tier);
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [
    members,
    search,
    groupFilter,
    tierFilter,
    roleFilter,
    sortKey,
    sortAsc,
    groupMap,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedMembers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredMembers.slice(start, start + PAGE_SIZE);
  }, [filteredMembers, safePage]);

  const hasActiveFilters =
    Boolean(search) ||
    groupFilter !== "all" ||
    tierFilter !== "all" ||
    roleFilter !== "all";

  const toggleSort = (key: MemberSortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
    setPage(1);
  };

  const sortIndicator = (key: MemberSortKey) =>
    sortKey === key ? (sortAsc ? " ↑" : " ↓") : "";

  return (
    <div className="space-y-4">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 w-full sm:w-auto min-w-0 sm:min-w-[200px] sm:max-w-xs">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or phone…"
              aria-label="Search members"
              className="w-full h-9 rounded-lg border border-[#E9E0D7] bg-white px-3 text-sm text-[#28241F] placeholder:text-[#9A9086] focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
            />
          </div>

          <select
            value={groupFilter}
            onChange={(e) => {
              setGroupFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by group"
            className="h-9 rounded-lg border border-[#E9E0D7] bg-white px-2.5 text-xs font-medium text-[#28241F] focus:border-[#704B35] focus:outline-none"
          >
            <option value="all">All Groups</option>
            <option value="parent">Parent Team Only</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={tierFilter}
            onChange={(e) => {
              setTierFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by tier"
            className="h-9 rounded-lg border border-[#E9E0D7] bg-white px-2.5 text-xs font-medium text-[#28241F] focus:border-[#704B35] focus:outline-none"
          >
            <option value="all">All Tiers</option>
            <option value="coordinator">Coordinator</option>
            <option value="assistant_coordinator">Asst Coordinator</option>
            <option value="core_team_coordinator">Core Team Coordinator</option>
            <option value="core_team_asst_coordinator">
              Core Team Asst Coordinator
            </option>
            <option value="core_member">Core Team Member</option>
            <option value="responsible">Responsible</option>
            <option value="elder">Elder</option>
            <option value="chaplain">Chaplain</option>
            <option value="animator">Animator</option>
            <option value="member">Member</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by role"
            className="h-9 rounded-lg border border-[#E9E0D7] bg-white px-2.5 text-xs font-medium text-[#28241F] focus:border-[#704B35] focus:outline-none"
          >
            <option value="all">All Roles</option>
            {roleOptions.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setGroupFilter("all");
                setTierFilter("all");
                setRoleFilter("all");
                setPage(1);
              }}
              className="h-9 rounded-lg px-2.5 text-xs font-medium text-[#704B35] hover:bg-[#F6F2ED] cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>

        {canManageMembers && (
          <button
            type="button"
            onClick={onAddMember}
            className="h-9 rounded-lg bg-[#704B35] px-3.5 text-xs font-medium text-white hover:bg-[#5E3E2B] cursor-pointer shrink-0 transition-colors"
          >
            + Add Member
          </button>
        )}
      </div>

      {/* Empty State */}
      {filteredMembers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#DFCBB8] bg-white px-6 py-12 text-center space-y-3">
          <p className="text-sm font-medium text-[#28241F]">
            {members.length === 0
              ? "No team members added yet"
              : "No members match the active search or filters"}
          </p>
          <p className="text-xs text-[#6E655D]">
            {members.length === 0
              ? "Add leaders, coordinators, or group members to build the directory."
              : "Try adjusting your search term or clearing the filters."}
          </p>
          {members.length === 0 && canManageMembers && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onAddMember}
                className="rounded-lg bg-[#704B35] px-4 py-2 text-xs font-medium text-white hover:bg-[#5E3E2B] cursor-pointer"
              >
                + Add First Member
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Data Table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E9E0D7] bg-white shadow-[0_1px_2px_rgba(40,36,31,0.04)]">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E9E0D7] bg-[#FAF8F5] text-xs font-medium text-[#6E655D]">
                  <th className="py-2.5 pl-4 pr-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("full_name")}
                      className="hover:text-[#28241F] cursor-pointer"
                    >
                      Member{sortIndicator("full_name")}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("group")}
                      className="hover:text-[#28241F] cursor-pointer"
                    >
                      Group / Sub-team{sortIndicator("group")}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("member_tier")}
                      className="hover:text-[#28241F] cursor-pointer"
                    >
                      Tier{sortIndicator("member_tier")}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Role Label</th>
                  <th className="py-2.5 px-3">Phone Number</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E0D7] text-sm">
                {paginatedMembers.map((m) => {
                  const grp = m.group_id ? groupMap.get(m.group_id) : null;
                  const isPending = m.id.startsWith("opt-");
                  const tierLabel = TIER_LABELS[m.member_tier] ?? m.member_tier;
                  const tierStyle =
                    TIER_BADGE_STYLES[m.member_tier] ??
                    TIER_BADGE_STYLES.member;

                  return (
                    <tr
                      key={m.id}
                      className={`hover:bg-[#FAF8F5] transition-colors ${
                        isPending ? "opacity-60" : ""
                      }`}
                    >
                      <td className="py-3 pl-4 pr-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {m.photo_url ? (
                            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#E9E0D7] bg-[#F6F2ED]">
                              <Image
                                src={m.photo_url}
                                alt={m.full_name}
                                fill
                                sizes="36px"
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E9E0D7] bg-[#F6F2ED] text-xs font-semibold text-[#704B35]">
                              {m.initials}
                            </span>
                          )}
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onViewMember(m)}
                              className="font-medium text-[#28241F] hover:text-[#704B35] hover:underline underline-offset-2 truncate text-left cursor-pointer"
                            >
                              {m.full_name}
                            </button>
                            {!m.is_active && (
                              <span className="ml-2 rounded bg-[#F6F2ED] border border-[#E9E0D7] px-1.5 py-0.5 text-[10px] font-medium text-[#6E655D]">
                                Inactive
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#5C544D]">
                        {grp ? (
                          <span className="inline-flex items-center rounded-md bg-[#F6F2ED] border border-[#E9E0D7] px-2 py-0.5 font-medium text-[#28241F]">
                            {grp.name}
                          </span>
                        ) : (
                          <span className="text-[#6E655D]">Parent Team</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${tierStyle}`}
                        >
                          {tierLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#5C544D]">
                        {m.role_label}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#5C544D] tabular-nums">
                        {m.phone_display || (
                          <span className="text-[#A89F96]">—</span>
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {(() => {
                            const whatsappUrl = buildWhatsAppHref(m.phone_display);
                            return whatsappUrl ? (
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Message ${m.full_name} on WhatsApp`}
                                aria-label={`Message ${m.full_name} on WhatsApp`}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-700/25 bg-emerald-50 px-2.5 text-[11px] font-medium text-emerald-900 hover:bg-emerald-100 transition-colors"
                              >
                                WhatsApp ↗
                              </a>
                            ) : null;
                          })()}

                          <RowActionsMenu
                            ariaLabel={`Actions for ${m.full_name}`}
                            items={[
                              {
                                label: "View Details",
                                onClick: () => onViewMember(m),
                              },
                              ...(canManageMembers
                                ? [
                                    {
                                      label: "Edit Member",
                                      onClick: () => onEditMember(m),
                                    },
                                    ...(!m.id.startsWith("team-coord-")
                                      ? [
                                          {
                                            label: "Delete Member",
                                            tone: "danger" as const,
                                            onClick: () => onDeleteMember(m),
                                          },
                                        ]
                                      : []),
                                  ]
                                : []),
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Member Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {paginatedMembers.map((m) => {
              const grp = m.group_id ? groupMap.get(m.group_id) : null;
              const tierLabel = TIER_LABELS[m.member_tier] ?? m.member_tier;
              const tierStyle =
                TIER_BADGE_STYLES[m.member_tier] ?? TIER_BADGE_STYLES.member;

              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-[#E9E0D7] bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {m.photo_url ? (
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#E9E0D7]">
                          <Image
                            src={m.photo_url}
                            alt={m.full_name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E9E0D7] bg-[#F6F2ED] text-xs font-semibold text-[#704B35]">
                          {m.initials}
                        </span>
                      )}
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onViewMember(m)}
                          className="text-sm font-semibold text-[#28241F] hover:text-[#704B35] truncate text-left cursor-pointer"
                        >
                          {m.full_name}
                        </button>
                        <p className="text-xs text-[#6E655D] truncate">
                          {grp ? grp.name : "Parent Team"} · {m.role_label}
                        </p>
                      </div>
                    </div>

                    <RowActionsMenu
                      ariaLabel={`Actions for ${m.full_name}`}
                      items={[
                        {
                          label: "View Details",
                          onClick: () => onViewMember(m),
                        },
                        ...(canManageMembers
                          ? [
                              {
                                label: "Edit Member",
                                onClick: () => onEditMember(m),
                              },
                              ...(!m.id.startsWith("team-coord-")
                                ? [
                                    {
                                      label: "Delete Member",
                                      tone: "danger" as const,
                                      onClick: () => onDeleteMember(m),
                                    },
                                  ]
                                : []),
                            ]
                          : []),
                      ]}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E9E0D7]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${tierStyle}`}
                      >
                        {tierLabel}
                      </span>
                      {m.phone_display && (
                        <span className="text-xs text-[#5C544D] tabular-nums">
                          {m.phone_display}
                        </span>
                      )}
                    </div>

                    {(() => {
                      const whatsappUrl = buildWhatsAppHref(m.phone_display);
                      return whatsappUrl ? (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center rounded-lg border border-emerald-700/25 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900"
                        >
                          WhatsApp ↗
                        </a>
                      ) : null;
                    })()}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#6E655D]">
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredMembers.length)} of{" "}
                {filteredMembers.length} members
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[#E9E0D7] bg-white px-3 py-1.5 font-medium text-[#28241F] hover:bg-[#F6F2ED] disabled:opacity-45 cursor-pointer"
                >
                  Previous
                </button>
                <span className="px-2 tabular-nums">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-[#E9E0D7] bg-white px-3 py-1.5 font-medium text-[#28241F] hover:bg-[#F6F2ED] disabled:opacity-45 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
