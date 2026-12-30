"use client";

import { useMemo, useState } from "react";
import type { TeamGroupRecord, TeamMemberRecord } from "@/lib/cms/types";
import { RowActionsMenu } from "./TeamManagementPrimitives";

type GroupSortKey = "display_order" | "name" | "area" | "members";

export function GroupsDirectoryTab({
  groups,
  members,
  canManageGroups,
  onAddGroup,
  onEditGroup,
  onDeleteGroup,
}: {
  groups: TeamGroupRecord[];
  members: TeamMemberRecord[];
  canManageGroups: boolean;
  onAddGroup: () => void;
  onEditGroup: (group: TeamGroupRecord) => void;
  onDeleteGroup: (group: TeamGroupRecord) => void;
}) {
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("all");
  const [sortKey, setSortKey] = useState<GroupSortKey>("display_order");
  const [sortAsc, setSortAsc] = useState(true);

  const memberCountByGroup = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of members) {
      if (m.group_id) {
        map.set(m.group_id, (map.get(m.group_id) ?? 0) + 1);
      }
    }
    return map;
  }, [members]);

  const areas = useMemo(() => {
    const set = new Set<string>();
    for (const g of groups) {
      if (g.area.trim()) set.add(g.area.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [groups]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = groups.filter((g) => {
      if (areaFilter !== "all" && g.area.trim() !== areaFilter) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) || g.area.toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "display_order") {
        cmp = a.display_order - b.display_order;
      } else if (sortKey === "name") {
        cmp = a.name.localeCompare(b.name);
      } else if (sortKey === "area") {
        cmp = a.area.localeCompare(b.area);
      } else {
        const countA = memberCountByGroup.get(a.id) ?? a.members_count ?? 0;
        const countB = memberCountByGroup.get(b.id) ?? b.members_count ?? 0;
        cmp = countA - countB;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [groups, search, areaFilter, sortKey, sortAsc, memberCountByGroup]);

  const toggleSort = (key: GroupSortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const sortIndicator = (key: GroupSortKey) =>
    sortKey === key ? (sortAsc ? " ↑" : " ↓") : "";

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 w-full sm:w-auto min-w-0 sm:min-w-[200px] sm:max-w-sm">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search groups or areas…"
              aria-label="Search groups"
              className="w-full h-9 rounded-lg border border-[#E9E0D7] bg-white pl-3 pr-3 text-sm text-[#28241F] placeholder:text-[#9A9086] focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
            />
          </div>

          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            aria-label="Filter by area"
            className="h-9 rounded-lg border border-[#E9E0D7] bg-white px-3 text-xs font-medium text-[#28241F] focus:border-[#704B35] focus:outline-none"
          >
            <option value="all">All Areas</option>
            {areas.map((areaName) => (
              <option key={areaName} value={areaName}>
                {areaName}
              </option>
            ))}
          </select>

          {(search || areaFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setAreaFilter("all");
              }}
              className="h-9 rounded-lg px-2.5 text-xs font-medium text-[#704B35] hover:bg-[#F6F2ED] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {canManageGroups && (
          <button
            type="button"
            onClick={onAddGroup}
            className="h-9 rounded-lg bg-[#704B35] px-3.5 text-xs font-medium text-white hover:bg-[#5E3E2B] cursor-pointer shrink-0 transition-colors"
          >
            + Add Group
          </button>
        )}
      </div>

      {/* Empty State */}
      {filteredGroups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#DFCBB8] bg-white px-6 py-12 text-center space-y-3">
          <p className="text-sm font-medium text-[#28241F]">
            {groups.length === 0
              ? "No groups created yet"
              : "No groups match your search or area filter"}
          </p>
          <p className="text-xs text-[#6E655D]">
            {groups.length === 0
              ? "Create sub-teams, college units, or regional groups to organize members."
              : "Try clearing the active filters or searching a different name."}
          </p>
          {groups.length === 0 && canManageGroups && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onAddGroup}
                className="rounded-lg bg-[#704B35] px-4 py-2 text-xs font-medium text-white hover:bg-[#5E3E2B] cursor-pointer"
              >
                + Add First Group
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Data Table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E9E0D7] bg-white shadow-[0_1px_2px_rgba(40,36,31,0.04)]">
            <table className="w-full min-w-[540px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E9E0D7] bg-[#FAF8F5] text-xs font-medium text-[#6E655D]">
                  <th className="py-2.5 pl-4 pr-3 w-20">
                    <button
                      type="button"
                      onClick={() => toggleSort("display_order")}
                      className="hover:text-[#28241F] cursor-pointer"
                    >
                      Order{sortIndicator("display_order")}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("name")}
                      className="hover:text-[#28241F] cursor-pointer"
                    >
                      Group Name{sortIndicator("name")}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("area")}
                      className="hover:text-[#28241F] cursor-pointer"
                    >
                      Area{sortIndicator("area")}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("members")}
                      className="hover:text-[#28241F] cursor-pointer"
                    >
                      Members{sortIndicator("members")}
                    </button>
                  </th>
                  <th className="py-2.5 pl-3 pr-4 text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E0D7] text-sm">
                {filteredGroups.map((g) => {
                  const memberCount =
                    memberCountByGroup.get(g.id) ?? g.members_count ?? 0;
                  const isPending = g.id.startsWith("opt-");
                  return (
                    <tr
                      key={g.id}
                      className={`hover:bg-[#FAF8F5] transition-colors ${
                        isPending ? "opacity-60" : ""
                      }`}
                    >
                      <td className="py-3 pl-4 pr-3 text-xs font-medium text-[#6E655D] tabular-nums">
                        #{String(g.display_order).padStart(2, "0")}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#28241F]">
                            {g.name}
                          </span>
                          {!g.is_active && (
                            <span className="rounded-md bg-[#F6F2ED] border border-[#E9E0D7] px-1.5 py-0.5 text-[10px] font-medium text-[#6E655D]">
                              Hidden
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#5C544D]">
                        {g.area}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#5C544D] tabular-nums">
                        {memberCount}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right">
                        {canManageGroups && (
                          <RowActionsMenu
                            ariaLabel={`Actions for ${g.name}`}
                            items={[
                              { label: "Edit Group", onClick: () => onEditGroup(g) },
                              {
                                label: "Delete Group",
                                tone: "danger",
                                onClick: () => onDeleteGroup(g),
                              },
                            ]}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredGroups.map((g) => {
              const memberCount =
                memberCountByGroup.get(g.id) ?? g.members_count ?? 0;
              return (
                <div
                  key={g.id}
                  className="rounded-xl border border-[#E9E0D7] bg-white p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-medium text-[#6E655D] tabular-nums">
                        #{String(g.display_order).padStart(2, "0")} · {g.area}
                      </span>
                      <h3 className="text-sm font-semibold text-[#28241F]">
                        {g.name}
                      </h3>
                    </div>
                    {canManageGroups && (
                      <RowActionsMenu
                        ariaLabel={`Actions for ${g.name}`}
                        items={[
                          { label: "Edit Group", onClick: () => onEditGroup(g) },
                          {
                            label: "Delete Group",
                            tone: "danger",
                            onClick: () => onDeleteGroup(g),
                          },
                        ]}
                      />
                    )}
                  </div>
                  <div className="text-xs text-[#6E655D]">
                    {memberCount} {memberCount === 1 ? "member" : "members"}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
