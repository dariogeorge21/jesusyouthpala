"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import {
  MagneticSaveButton,
  type SaveButtonPhase,
} from "@/components/admin/gallery/GalleryMotionPrimitives";
import {
  emitCrudParticles,
  snapshotElementCenter,
} from "@/components/ui/CrudParticles";
import type { TeamRecord } from "@/lib/cms/types";

export interface MembershipPermissionInput {
  team_id: string;
  can_read_announcements: boolean;
  can_create_announcements: boolean;
  can_read_activities: boolean;
  can_create_activities: boolean;
  can_read_private_prayer_requests: boolean;
  can_manage_prayer_corner: boolean;
  can_manage_prayers: boolean;
  can_manage_team_members: boolean;
  can_manage_team_groups: boolean;
  can_manage_gallery_images: boolean;
  can_manage_gallery_videos: boolean;
  can_manage_calendar: boolean;
}

export interface AdminUserRow {
  user_id: string;
  email: string;
  full_name: string;
  role: "super_admin" | "team_admin";
  is_active: boolean;
  admin_team_memberships: (MembershipPermissionInput & {
    id: string;
    teams:
      | { name: string; slug: string }
      | { name: string; slug: string }[]
      | null;
  })[];
}

export interface AccessUserSavePayload {
  user_id?: string;
  full_name: string;
  email: string;
  password?: string;
  role: "super_admin" | "team_admin";
  memberships: MembershipPermissionInput[];
}

function createDefaultMembership(
  teamId: string,
  slug: string
): MembershipPermissionInput {
  const isIntercession = slug === "intercession-team";
  const isCampus = slug === "campus-team";
  return {
    team_id: teamId,
    can_read_announcements: true,
    can_create_announcements: false,
    can_read_activities: true,
    can_create_activities: false,
    can_read_private_prayer_requests: isIntercession,
    can_manage_prayer_corner: isIntercession,
    can_manage_prayers: isIntercession,
    can_manage_team_members: isCampus,
    can_manage_team_groups: isCampus,
    can_manage_gallery_images: true,
    can_manage_gallery_videos: false,
    can_manage_calendar: true,
  };
}

function PermissionSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [squashing, setSquashing] = useState(false);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={(e) => {
        const next = !checked;
        setSquashing(true);
        setTimeout(() => setSquashing(false), 240);
        if (next && !prefersReduced) {
          emitCrudParticles("create", snapshotElementCenter(e.currentTarget));
        }
        onChange(next);
      }}
      className={`flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
        checked
          ? "border-primary/40 bg-[#FAF5EE] text-on-surface"
          : "border-primary/15 bg-white text-on-surface-muted hover:border-primary/25"
      }`}
    >
      <span className="font-medium leading-tight">{label}</span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-primary" : "bg-[#E2D8CE]"
        }`}
      >
        <motion.span
          animate={
            prefersReduced
              ? { x: checked ? 18 : 2 }
              : {
                  x: checked ? 18 : 2,
                  scaleX: squashing ? 1.22 : 1,
                  scaleY: squashing ? 0.85 : 1,
                }
          }
          transition={{ type: "spring", stiffness: 520, damping: 28 }}
          className="inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs"
        />
      </span>
    </button>
  );
}

export function AccessUserDrawer({
  editingUser,
  teams,
  savePhase,
  onClose,
  onSave,
}: {
  editingUser: AdminUserRow | null;
  teams: Pick<TeamRecord, "id" | "name" | "slug">[];
  savePhase: SaveButtonPhase;
  onClose: () => void;
  onSave: (payload: AccessUserSavePayload) => Promise<void>;
}) {
  const prefersReduced = useReducedMotion();

  // Exclude Zonal Council from specific-team dropdowns
  const assignableTeams = useMemo(
    () =>
      teams.filter(
        (t) =>
          t.slug !== "zonal-council" &&
          !t.name.toLowerCase().includes("zonal council")
      ),
    [teams]
  );

  const [fullName, setFullName] = useState(editingUser?.full_name ?? "");
  const [email, setEmail] = useState(editingUser?.email ?? "");
  const [password, setPassword] = useState("");
  // Default selection is NULL ("") on create
  const [role, setRole] = useState<"super_admin" | "team_admin" | "">(
    editingUser?.role ?? ""
  );
  // Active team rows assigned in drawer (starts with 1 empty null slot when creating a team_admin)
  const [assignedTeamIds, setAssignedTeamIds] = useState<string[]>(() => {
    if (editingUser && editingUser.admin_team_memberships.length > 0) {
      return editingUser.admin_team_memberships.map((m) => m.team_id);
    }
    return [""];
  });
  const [permissionsByTeam, setPermissionsByTeam] = useState<
    Record<string, MembershipPermissionInput>
  >(() => {
    if (!editingUser) return {};
    const map: Record<string, MembershipPermissionInput> = {};
    for (const m of editingUser.admin_team_memberships) {
      map[m.team_id] = {
        team_id: m.team_id,
        can_read_announcements: m.can_read_announcements,
        can_create_announcements: m.can_create_announcements,
        can_read_activities: m.can_read_activities,
        can_create_activities: m.can_create_activities,
        can_read_private_prayer_requests: m.can_read_private_prayer_requests,
        can_manage_prayer_corner: m.can_manage_prayer_corner,
        can_manage_prayers: m.can_manage_prayers,
        can_manage_team_members: m.can_manage_team_members,
        can_manage_team_groups: m.can_manage_team_groups,
        can_manage_gallery_images: m.can_manage_gallery_images,
        can_manage_gallery_videos: m.can_manage_gallery_videos,
        can_manage_calendar: m.can_manage_calendar,
      };
    }
    return map;
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [onClose]);

  const handleSelectTeamAtRow = (rowIndex: number, nextTeamId: string) => {
    setAssignedTeamIds((prev) => {
      const copy = [...prev];
      const oldTeamId = copy[rowIndex];
      copy[rowIndex] = nextTeamId;

      if (nextTeamId) {
        const teamMeta = assignableTeams.find((t) => t.id === nextTeamId);
        setPermissionsByTeam((pMap) => {
          const nextMap = { ...pMap };
          if (oldTeamId && oldTeamId !== nextTeamId) {
            delete nextMap[oldTeamId];
          }
          if (!nextMap[nextTeamId]) {
            nextMap[nextTeamId] = createDefaultMembership(
              nextTeamId,
              teamMeta?.slug ?? ""
            );
          }
          return nextMap;
        });
      } else if (oldTeamId) {
        setPermissionsByTeam((pMap) => {
          const nextMap = { ...pMap };
          delete nextMap[oldTeamId];
          return nextMap;
        });
      }
      return copy;
    });
    setErrors((e) => ({ ...e, teams: "" }));
  };

  const handleRemoveTeamRow = (rowIndex: number) => {
    const removedId = assignedTeamIds[rowIndex];
    setAssignedTeamIds((prev) => prev.filter((_, idx) => idx !== rowIndex));
    if (removedId) {
      setPermissionsByTeam((pMap) => {
        const nextMap = { ...pMap };
        delete nextMap[removedId];
        return nextMap;
      });
    }
  };

  const updateFlag = (
    teamId: string,
    key: keyof Omit<MembershipPermissionInput, "team_id">,
    val: boolean
  ) => {
    setPermissionsByTeam((prev) => {
      const cur = prev[teamId];
      if (!cur) return prev;
      return { ...prev, [teamId]: { ...cur, [key]: val } };
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savePhase === "loading") return;

    const errs: Record<string, string> = {};
    if (fullName.trim().length < 2)
      errs.fullName = "Enter coordinator full name (min 2 chars).";
    if (!editingUser) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errs.email = "Enter a valid login email address.";
      }
      if (password.length < 8) {
        errs.password = "Password must be at least 8 characters.";
      }
    }
    if (!role) {
      errs.role = "Select an access tier.";
    }
    const validTeamIds = assignedTeamIds.filter(Boolean);
    if (role === "team_admin" && validTeamIds.length === 0) {
      errs.teams = "Select at least one team to assign.";
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const memberships =
      role === "super_admin"
        ? []
        : validTeamIds
            .map((id) => permissionsByTeam[id])
            .filter((m): m is MembershipPermissionInput => Boolean(m));

    await onSave({
      user_id: editingUser?.user_id,
      full_name: fullName.trim(),
      email: email.trim(),
      ...(editingUser ? {} : { password }),
      role: role as "super_admin" | "team_admin",
      memberships,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={editingUser ? "Edit Access & Permissions" : "Create New Access"}
    >
      <motion.div
        initial={prefersReduced ? false : { x: "100%", opacity: 0.9 }}
        animate={{ x: 0, opacity: 1 }}
        exit={prefersReduced ? { opacity: 0 } : { x: "100%", opacity: 0.85 }}
        transition={{ type: "spring", stiffness: 360, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-[92dvh] sm:h-full w-full sm:max-w-[540px] flex-col rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-primary/20 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-primary/12 px-5 py-4 sm:px-6 shrink-0">
          <div>
            <h2 className="font-display text-xl text-on-surface">
              {editingUser ? "Edit Access & Permissions" : "Create New Access"}
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-muted">
              {editingUser
                ? `Managing access for ${editingUser.email}`
                : "Assign a Zonal Council login or a specific ministry team account."}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-white text-on-surface-muted hover:bg-[#FAF7F2] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-6"
        >
          {/* Account Details */}
          <section className="space-y-4">
            <h3 className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
              Account Details
            </h3>

            <div>
              <label
                htmlFor="acc-name"
                className="block text-xs font-medium text-on-surface mb-1.5"
              >
                Full Name <span className="text-red-700">*</span>
              </label>
              <input
                id="acc-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setErrors((p) => ({ ...p, fullName: "" }));
                }}
                placeholder="e.g. Sebin Jo Saji"
                className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                  errors.fullName ? "border-red-700/70" : "border-primary/25"
                }`}
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-700">{errors.fullName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="acc-email"
                className="block text-xs font-medium text-on-surface mb-1.5"
              >
                Login Email <span className="text-red-700">*</span>
              </label>
              <input
                id="acc-email"
                type="email"
                disabled={Boolean(editingUser)}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((p) => ({ ...p, email: "" }));
                }}
                placeholder="campus@jesusyouthpala.org"
                className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm disabled:bg-[#FAF7F2] disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                  errors.email ? "border-red-700/70" : "border-primary/25"
                }`}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-700">{errors.email}</p>
              )}
            </div>

            {!editingUser && (
              <div>
                <label
                  htmlFor="acc-password"
                  className="block text-xs font-medium text-on-surface mb-1.5"
                >
                  Initial Password <span className="text-red-700">*</span>
                </label>
                <input
                  id="acc-password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((p) => ({ ...p, password: "" }));
                  }}
                  placeholder="Minimum 8 characters"
                  className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                    errors.password ? "border-red-700/70" : "border-primary/25"
                  }`}
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-red-700">{errors.password}</p>
                )}
              </div>
            )}
          </section>

          {/* Access Tier (default = null) */}
          <section className="space-y-3 border-t border-primary/10 pt-5">
            <label
              htmlFor="acc-role"
              className="block font-label text-[11px] uppercase tracking-wider text-on-surface-muted"
            >
              Access Tier <span className="text-red-700">*</span>
            </label>
            <select
              id="acc-role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value as "super_admin" | "team_admin" | "");
                setErrors((p) => ({ ...p, role: "", teams: "" }));
              }}
              className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                !role ? "text-on-surface-muted" : "text-on-surface"
              } ${errors.role ? "border-red-700/70" : "border-primary/25"}`}
            >
              <option value="">Select access tier…</option>
              <option value="super_admin">
                Zonal Council (Full Access — All Teams)
              </option>
              <option value="team_admin">
                Specific Ministry / Team (Scoped Access)
              </option>
            </select>
            {errors.role && (
              <p className="text-xs text-red-700">{errors.role}</p>
            )}

            {role === "super_admin" && (
              <div className="rounded-xl border border-emerald-700/20 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950">
                <strong>Zonal Council access selected.</strong> This account
                automatically receives full access across all teams, content,
                storage, and user management. No separate team assignment is
                needed.
              </div>
            )}
          </section>

          {/* Specific Team Assignment (only when team_admin selected) */}
          {role === "team_admin" && (
            <section className="space-y-4 border-t border-primary/10 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
                    Assign Team &amp; Permissions
                  </h3>
                  <p className="text-xs text-on-surface-muted mt-0.5">
                    Choose a team below to configure its permissions.
                  </p>
                </div>
                {assignedTeamIds.length < assignableTeams.length && (
                  <button
                    type="button"
                    onClick={() => setAssignedTeamIds((prev) => [...prev, ""])}
                    className="rounded-lg border border-primary/25 bg-white px-2.5 py-1 text-xs font-medium text-primary hover:bg-[#FAF5EE] cursor-pointer"
                  >
                    + Assign another team
                  </button>
                )}
              </div>

              {errors.teams && (
                <p className="text-xs text-red-700">{errors.teams}</p>
              )}

              <div className="space-y-4">
                {assignedTeamIds.map((selectedTeamId, idx) => {
                  const takenElsewhere = new Set(
                    assignedTeamIds.filter((id, i) => i !== idx && Boolean(id))
                  );
                  const teamMeta = assignableTeams.find(
                    (t) => t.id === selectedTeamId
                  );
                  const perms = selectedTeamId
                    ? permissionsByTeam[selectedTeamId]
                    : null;
                  const isIntercession =
                    teamMeta?.slug === "intercession-team";

                  return (
                    <div
                      key={`assign-${idx}`}
                      className="rounded-xl border border-primary/18 bg-[#FAF7F2]/60 p-4 space-y-4"
                    >
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Select team ${idx + 1}`}
                          value={selectedTeamId}
                          onChange={(e) =>
                            handleSelectTeamAtRow(idx, e.target.value)
                          }
                          className={`flex-1 h-10 rounded-lg border border-primary/25 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                            selectedTeamId
                              ? "text-on-surface font-medium"
                              : "text-on-surface-muted"
                          }`}
                        >
                          <option value="">Select a team…</option>
                          {assignableTeams.map((t) => (
                            <option
                              key={t.id}
                              value={t.id}
                              disabled={takenElsewhere.has(t.id)}
                            >
                              {t.name}
                              {takenElsewhere.has(t.id)
                                ? " (Already assigned)"
                                : ""}
                            </option>
                          ))}
                        </select>

                        {assignedTeamIds.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveTeamRow(idx)}
                            aria-label="Remove team assignment"
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-800/20 bg-white text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      {perms && selectedTeamId && (
                        <div className="space-y-3 border-t border-primary/12 pt-3">
                          <div className="space-y-1.5">
                            <p className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                              Announcements &amp; Activities
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <PermissionSwitch
                                label="Read Announcements"
                                checked={perms.can_read_announcements}
                                onChange={(v) =>
                                  updateFlag(
                                    selectedTeamId,
                                    "can_read_announcements",
                                    v
                                  )
                                }
                              />
                              <PermissionSwitch
                                label="Create Announcements"
                                checked={perms.can_create_announcements}
                                onChange={(v) =>
                                  updateFlag(
                                    selectedTeamId,
                                    "can_create_announcements",
                                    v
                                  )
                                }
                              />
                              <PermissionSwitch
                                label="Read Activities"
                                checked={perms.can_read_activities}
                                onChange={(v) =>
                                  updateFlag(
                                    selectedTeamId,
                                    "can_read_activities",
                                    v
                                  )
                                }
                              />
                              <PermissionSwitch
                                label="Create Activities"
                                checked={perms.can_create_activities}
                                onChange={(v) =>
                                  updateFlag(
                                    selectedTeamId,
                                    "can_create_activities",
                                    v
                                  )
                                }
                              />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <p className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                              Directory, Gallery &amp; Calendar
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <PermissionSwitch
                                label="Manage Team Members"
                                checked={perms.can_manage_team_members}
                                onChange={(v) =>
                                  updateFlag(
                                    selectedTeamId,
                                    "can_manage_team_members",
                                    v
                                  )
                                }
                              />
                              <PermissionSwitch
                                label="Manage Groups / Sub-Teams"
                                checked={perms.can_manage_team_groups}
                                onChange={(v) =>
                                  updateFlag(
                                    selectedTeamId,
                                    "can_manage_team_groups",
                                    v
                                  )
                                }
                              />
                              <PermissionSwitch
                                label="Gallery Images"
                                checked={perms.can_manage_gallery_images}
                                onChange={(v) =>
                                  updateFlag(
                                    selectedTeamId,
                                    "can_manage_gallery_images",
                                    v
                                  )
                                }
                              />
                              <PermissionSwitch
                                label="Gallery Videos"
                                checked={perms.can_manage_gallery_videos}
                                onChange={(v) =>
                                  updateFlag(
                                    selectedTeamId,
                                    "can_manage_gallery_videos",
                                    v
                                  )
                                }
                              />
                              <PermissionSwitch
                                label="Gathering Calendar"
                                checked={perms.can_manage_calendar}
                                onChange={(v) =>
                                  updateFlag(
                                    selectedTeamId,
                                    "can_manage_calendar",
                                    v
                                  )
                                }
                              />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <p className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                              Prayer Access
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <PermissionSwitch
                                label="Read Private Requests"
                                checked={perms.can_read_private_prayer_requests}
                                onChange={(v) =>
                                  updateFlag(
                                    selectedTeamId,
                                    "can_read_private_prayer_requests",
                                    v
                                  )
                                }
                              />
                              {isIntercession && (
                                <>
                                  <PermissionSwitch
                                    label="Manage Prayers"
                                    checked={perms.can_manage_prayers}
                                    onChange={(v) =>
                                      updateFlag(
                                        selectedTeamId,
                                        "can_manage_prayers",
                                        v
                                      )
                                    }
                                  />
                                  <PermissionSwitch
                                    label="Prayer Corner Settings"
                                    checked={perms.can_manage_prayer_corner}
                                    onChange={(v) =>
                                      updateFlag(
                                        selectedTeamId,
                                        "can_manage_prayer_corner",
                                        v
                                      )
                                    }
                                  />
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 border-t border-primary/12 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-primary/20 bg-white px-4 text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
            >
              Cancel
            </button>
            <MagneticSaveButton
              phase={savePhase}
              idleLabel={editingUser ? "Save Permissions" : "Create Access"}
            />
          </div>
        </form>
      </motion.div>
    </div>
  );
}
