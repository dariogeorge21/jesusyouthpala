"use client";

import { useRef, useState } from "react";
import { Win10Spinner } from "@/components/admin/CmsLoadingIndicator";
import {
  R2ImageUploader,
  type R2ImageUploaderHandle,
} from "@/components/admin/R2ImageUploader";
import type {
  TeamGroupRecord,
  TeamMemberRecord,
  TeamMemberTier,
} from "@/lib/cms/types";
import { SlideOverDrawer } from "./TeamManagementPrimitives";

export interface MemberFormValues {
  id?: string;
  group_id: string | null;
  member_tier: TeamMemberTier;
  role_label: string;
  full_name: string;
  phone_display: string | null;
  photo_asset_id: string | null;
  photo_url: string | null;
  note: string | null;
  display_order: number;
  is_active: boolean;
  uploadedJustNowId: string | null;
}

const ROLE_OPTIONS: {
  key: Exclude<TeamMemberTier, "leader">;
  label: string;
  priority: number;
}[] = [
  { key: "coordinator", label: "Coordinator", priority: 1 },
  { key: "assistant_coordinator", label: "Asst Coordinator", priority: 2 },
  { key: "core_team_coordinator", label: "Core Team Coordinator", priority: 3 },
  {
    key: "core_team_asst_coordinator",
    label: "Core Team Asst Coordinator",
    priority: 4,
  },
  { key: "core_member", label: "Core Team Member", priority: 5 },
  { key: "responsible", label: "Responsible", priority: 6 },
  { key: "elder", label: "Elder", priority: 7 },
  { key: "chaplain", label: "Chaplain", priority: 8 },
  { key: "animator", label: "Animator", priority: 9 },
  { key: "member", label: "Member", priority: 10 },
];

const ROLE_BY_LABEL = new Map<string, Exclude<TeamMemberTier, "leader">>(
  ROLE_OPTIONS.map((r) => [r.label.toLowerCase(), r.key])
);

function parseInitialRoleState(member: TeamMemberRecord | null): {
  multiRole: boolean;
  selectedRoles: Exclude<TeamMemberTier, "leader">[];
  hasCustom: boolean;
  customRole: string;
} {
  if (!member) {
    return {
      multiRole: false,
      selectedRoles: [],
      hasCustom: false,
      customRole: "",
    };
  }

  const parts = member.role_label
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const matched: Exclude<TeamMemberTier, "leader">[] = [];
  const unmatched: string[] = [];

  for (const part of parts) {
    const found = ROLE_BY_LABEL.get(part.toLowerCase());
    if (found) {
      if (!matched.includes(found)) matched.push(found);
    } else {
      unmatched.push(part);
    }
  }

  if (matched.length === 0 && unmatched.length === 0) {
    const fallbackTier: Exclude<TeamMemberTier, "leader"> =
      member.member_tier === "leader" ? "coordinator" : member.member_tier;
    return {
      multiRole: false,
      selectedRoles: [fallbackTier],
      hasCustom: false,
      customRole: "",
    };
  }

  const hasCustom = unmatched.length > 0;
  const multiRole = matched.length > 1 || (matched.length >= 1 && hasCustom);

  return {
    multiRole,
    selectedRoles: matched,
    hasCustom,
    customRole: unmatched.join(", "),
  };
}

function resolveTierAndLabel(params: {
  selectedRoles: Exclude<TeamMemberTier, "leader">[];
  hasCustom: boolean;
  customRole: string;
}): { memberTier: TeamMemberTier; roleLabel: string } | { error: string } {
  const { selectedRoles, hasCustom, customRole } = params;
  const trimmedCustom = customRole.trim();

  if (hasCustom && !trimmedCustom) {
    return { error: "Please specify the custom role." };
  }

  const labels: string[] = [];
  let bestTier: Exclude<TeamMemberTier, "leader"> = "member";
  let bestPriority = 999;

  for (const roleKey of selectedRoles) {
    const def = ROLE_OPTIONS.find((r) => r.key === roleKey);
    if (def) {
      labels.push(def.label);
      if (def.priority < bestPriority) {
        bestPriority = def.priority;
        bestTier = def.key;
      }
    }
  }

  if (hasCustom && trimmedCustom) {
    labels.push(trimmedCustom);
  }

  if (labels.length === 0) {
    return { error: "Select at least one role or specify a custom role." };
  }

  return {
    memberTier: bestTier,
    roleLabel: labels.join(", ").slice(0, 120),
  };
}

export function MemberDrawerForm({
  open,
  editingMember,
  defaultGroupId = "",
  teamName = "None (Parent Team)",
  groups,
  defaultOrder,
  saving,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editingMember: TeamMemberRecord | null;
  defaultGroupId?: string;
  teamName?: string;
  groups: TeamGroupRecord[];
  defaultOrder: number;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: MemberFormValues) => Promise<void>;
}) {
  const uploaderRef = useRef<R2ImageUploaderHandle | null>(null);
  const [prevKey, setPrevKey] = useState("");
  const currentKey = open
    ? `${editingMember?.id ?? "new-member"}-${defaultGroupId}`
    : "closed";

  const initialRoles = parseInitialRoleState(editingMember);

  const [fullName, setFullName] = useState(editingMember?.full_name ?? "");
  const [phoneDisplay, setPhoneDisplay] = useState(
    editingMember?.phone_display ?? ""
  );
  const [photoAssetId, setPhotoAssetId] = useState<string | null>(
    editingMember?.photo_asset_id ?? null
  );
  const [photoUrl, setPhotoUrl] = useState<string | null>(
    editingMember?.photo_url ?? null
  );
  const [groupId, setGroupId] = useState(
    editingMember?.group_id ?? defaultGroupId
  );
  const [multiRole, setMultiRole] = useState(initialRoles.multiRole);
  const [selectedRoles, setSelectedRoles] = useState<
    Exclude<TeamMemberTier, "leader">[]
  >(initialRoles.selectedRoles);
  const [hasCustomRole, setHasCustomRole] = useState(initialRoles.hasCustom);
  const [customRole, setCustomRole] = useState(initialRoles.customRole);
  const [note, setNote] = useState(editingMember?.note ?? "");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    if (open) {
      const parsed = parseInitialRoleState(editingMember);
      setFullName(editingMember?.full_name ?? "");
      setPhoneDisplay(editingMember?.phone_display ?? "");
      setPhotoAssetId(editingMember?.photo_asset_id ?? null);
      setPhotoUrl(editingMember?.photo_url ?? null);
      setGroupId(editingMember?.group_id ?? defaultGroupId);
      setMultiRole(parsed.multiRole);
      setSelectedRoles(parsed.selectedRoles);
      setHasCustomRole(parsed.hasCustom);
      setCustomRole(parsed.customRole);
      setNote(editingMember?.note ?? "");
      setError(null);
      setUploadingPhoto(false);
    }
  }

  const isBusy = saving || uploadingPhoto;

  const handleClose = () => {
    if (isBusy) return;
    uploaderRef.current?.clearStaged();
    onClose();
  };

  const toggleMultiRoleCheckbox = (key: Exclude<TeamMemberTier, "leader">) => {
    setSelectedRoles((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }

    const roleResult = resolveTierAndLabel({
      selectedRoles,
      hasCustom: hasCustomRole,
      customRole,
    });
    if ("error" in roleResult) {
      setError(roleResult.error);
      return;
    }

    setError(null);

    let committedAssetId = photoAssetId;
    let committedAssetUrl = photoUrl;
    let uploadedJustNowId: string | null = null;

    if (uploaderRef.current?.hasStagedFile()) {
      setUploadingPhoto(true);
      const uploaded = await uploaderRef.current.commitUpload(trimmedName);
      setUploadingPhoto(false);
      if (!uploaded) {
        setError("Photo upload failed. No member record was saved.");
        return;
      }
      committedAssetId = uploaded.id;
      committedAssetUrl = uploaded.public_url;
      uploadedJustNowId = uploaded.id;
    }

    await onSubmit({
      id: editingMember?.id.startsWith("team-coord-")
        ? undefined
        : editingMember?.id,
      group_id: groupId || null,
      member_tier: roleResult.memberTier,
      role_label: roleResult.roleLabel,
      full_name: trimmedName,
      phone_display: phoneDisplay.trim() || null,
      photo_asset_id: committedAssetId,
      photo_url: committedAssetUrl,
      note: note.trim() || null,
      display_order: editingMember?.display_order ?? defaultOrder,
      is_active: editingMember?.is_active ?? true,
      uploadedJustNowId,
    });
  };

  const singleSelectValue = hasCustomRole
    ? "custom"
    : (selectedRoles[0] ?? "");

  return (
    <SlideOverDrawer
      open={open}
      title={editingMember ? "Edit Member" : "Add Member"}
      subtitle={
        editingMember
          ? `Update ${editingMember.full_name}'s profile and assignment.`
          : "Add a coordinator, core member, or volunteer to the team directory."
      }
      onClose={handleClose}
      widthClass="sm:max-w-[520px]"
      footer={
        <>
          <button
            type="button"
            disabled={isBusy}
            onClick={handleClose}
            className="rounded-lg border border-[#E9E0D7] bg-white px-4 py-2 text-sm font-medium text-[#28241F] hover:bg-[#F6F2ED] cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="member-drawer-form"
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-lg bg-[#704B35] px-4 py-2 text-sm font-medium text-white hover:bg-[#5E3E2B] cursor-pointer disabled:opacity-65"
          >
            {isBusy && (
              <Win10Spinner size="sm" className="text-white" label="Saving" />
            )}
            <span>
              {uploadingPhoto
                ? "Uploading photo…"
                : saving
                  ? "Saving…"
                  : editingMember
                    ? "Save Changes"
                    : "Add Member"}
            </span>
          </button>
        </>
      }
    >
      <form
        id="member-drawer-form"
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
          >
            {error}
          </div>
        )}

        {/* Section 1: Personal Information */}
        <section className="space-y-4">
          <div className="border-b border-[#E9E0D7] pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#704B35]">
              Personal Information
            </h3>
          </div>

          <div>
            <label
              htmlFor="member-fullname-input"
              className="block text-xs font-medium text-[#28241F] mb-1.5"
            >
              Full Name <span className="text-red-600">*</span>
            </label>
            <input
              id="member-fullname-input"
              type="text"
              required
              maxLength={140}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Peter John"
              className="w-full h-10 rounded-lg border border-[#E9E0D7] bg-white px-3 text-sm text-[#28241F] placeholder:text-[#9A9086] focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
            />
          </div>

          <div>
            <label
              htmlFor="member-phone-input"
              className="block text-xs font-medium text-[#28241F] mb-1.5"
            >
              Phone Number{" "}
              <span className="text-[#6E655D] font-normal">(optional)</span>
            </label>
            <input
              id="member-phone-input"
              type="tel"
              maxLength={40}
              value={phoneDisplay}
              onChange={(e) => setPhoneDisplay(e.target.value)}
              placeholder="+91 94003 89831"
              className="w-full h-10 rounded-lg border border-[#E9E0D7] bg-white px-3 text-sm text-[#28241F] placeholder:text-[#9A9086] focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#28241F] mb-1.5">
              Profile Photo{" "}
              <span className="text-[#6E655D] font-normal">(optional)</span>
            </span>
            <R2ImageUploader
              ref={uploaderRef}
              deferred
              module="teams"
              currentImageUrl={photoUrl}
              altText={fullName || "Team member"}
              label="Select Photo"
              onUploaded={(asset) => {
                setPhotoAssetId(asset.id);
                setPhotoUrl(asset.public_url);
              }}
              onClear={() => {
                setPhotoAssetId(null);
                setPhotoUrl(null);
              }}
            />
          </div>
        </section>

        {/* Section 2: Team Assignment & Roles */}
        <section className="space-y-4">
          <div className="border-b border-[#E9E0D7] pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#704B35]">
              Team Assignment
            </h3>
          </div>

          <div>
            <label
              htmlFor="member-group-select"
              className="block text-xs font-medium text-[#28241F] mb-1.5"
            >
              Group / Sub-team{" "}
              <span className="text-[#6E655D] font-normal">(optional)</span>
            </label>
            <select
              id="member-group-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full h-10 rounded-lg border border-[#E9E0D7] bg-white px-3 text-sm text-[#28241F] focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
            >
              <option value="">
                Select a group (optional · {teamName.trim() || "Parent Team"})
              </option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} · {g.area}
                </option>
              ))}
            </select>
          </div>

          {/* Role Selection */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="block text-xs font-medium text-[#28241F]">
                Role <span className="text-red-600">*</span>
              </span>
              <label className="inline-flex items-center gap-2 text-xs text-[#5C544D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={multiRole}
                  onChange={(e) => {
                    const nextMulti = e.target.checked;
                    setMultiRole(nextMulti);
                    if (!nextMulti) {
                      if (hasCustomRole) {
                        setSelectedRoles([]);
                      } else {
                        setSelectedRoles((prev) =>
                          prev.length > 0 ? [prev[0]] : []
                        );
                      }
                    }
                  }}
                  className="h-3.5 w-3.5 accent-[#704B35]"
                />
                <span>More than one role</span>
              </label>
            </div>

            {!multiRole ? (
              <select
                aria-label="Member role"
                value={singleSelectValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "custom") {
                    setHasCustomRole(true);
                    setSelectedRoles([]);
                  } else if (val) {
                    setHasCustomRole(false);
                    setCustomRole("");
                    setSelectedRoles([
                      val as Exclude<TeamMemberTier, "leader">,
                    ]);
                  } else {
                    setHasCustomRole(false);
                    setCustomRole("");
                    setSelectedRoles([]);
                  }
                }}
                className="w-full h-10 rounded-lg border border-[#E9E0D7] bg-white px-3 text-sm text-[#28241F] focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
              >
                <option value="" disabled>
                  Select a role…
                </option>
                {ROLE_OPTIONS.map((role) => (
                  <option key={role.key} value={role.key}>
                    {role.label}
                  </option>
                ))}
                <option value="custom">Custom (Please specify)</option>
              </select>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl border border-[#E9E0D7] bg-[#FAF8F5] p-3">
                {ROLE_OPTIONS.map((role) => {
                  const checked = selectedRoles.includes(role.key);
                  return (
                    <label
                      key={role.key}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-[#28241F] hover:bg-white cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMultiRoleCheckbox(role.key)}
                        className="h-3.5 w-3.5 accent-[#704B35]"
                      />
                      <span>{role.label}</span>
                    </label>
                  );
                })}
                <label className="sm:col-span-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-[#28241F] hover:bg-white cursor-pointer border-t border-[#E9E0D7] pt-2.5 mt-0.5">
                  <input
                    type="checkbox"
                    checked={hasCustomRole}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setHasCustomRole(next);
                      if (!next) setCustomRole("");
                    }}
                    className="h-3.5 w-3.5 accent-[#704B35]"
                  />
                  <span>Custom (Please specify)</span>
                </label>
              </div>
            )}

            {hasCustomRole && (
              <div>
                <label
                  htmlFor="member-custom-role-input"
                  className="block text-xs font-medium text-[#28241F] mb-1.5"
                >
                  Specify Custom Role <span className="text-red-600">*</span>
                </label>
                <input
                  id="member-custom-role-input"
                  type="text"
                  required
                  maxLength={60}
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  placeholder="e.g. Prayer Animator, Worship Lead"
                  className="w-full h-10 rounded-lg border border-[#E9E0D7] bg-white px-3 text-sm text-[#28241F] placeholder:text-[#9A9086] focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
                />
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Additional Notes */}
        <section className="space-y-4">
          <div className="border-b border-[#E9E0D7] pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#704B35]">
              Additional Notes
            </h3>
          </div>

          <div>
            <label
              htmlFor="member-note-input"
              className="block text-xs font-medium text-[#28241F] mb-1.5"
            >
              Note{" "}
              <span className="text-[#6E655D] font-normal">(optional)</span>
            </label>
            <textarea
              id="member-note-input"
              rows={2}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional short note about ministry responsibility..."
              className="w-full rounded-lg border border-[#E9E0D7] bg-white p-3 text-sm text-[#28241F] placeholder:text-[#9A9086] focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
            />
          </div>
        </section>
      </form>
    </SlideOverDrawer>
  );
}
