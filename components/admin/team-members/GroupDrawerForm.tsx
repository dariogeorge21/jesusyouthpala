"use client";

import { useState } from "react";
import { Win10Spinner } from "@/components/admin/CmsLoadingIndicator";
import type { TeamGroupRecord } from "@/lib/cms/types";
import { SlideOverDrawer } from "./TeamManagementPrimitives";

export interface GroupFormValues {
  id?: string;
  name: string;
  area: string;
  display_order: number;
  is_active: boolean;
}

export function GroupDrawerForm({
  open,
  editingGroup,
  defaultOrder,
  saving,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editingGroup: TeamGroupRecord | null;
  defaultOrder: number;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: GroupFormValues) => Promise<void>;
}) {
  const [prevKey, setPrevKey] = useState("");
  const currentKey = open ? (editingGroup?.id ?? "new-group") : "closed";

  const [name, setName] = useState(editingGroup?.name ?? "");
  const [area, setArea] = useState(editingGroup?.area ?? "Pala");
  const [displayOrder, setDisplayOrder] = useState(
    editingGroup?.display_order ?? defaultOrder
  );
  const [isActive, setIsActive] = useState(editingGroup?.is_active ?? true);
  const [error, setError] = useState<string | null>(null);

  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    if (open) {
      setName(editingGroup?.name ?? "");
      setArea(editingGroup?.area ?? "Pala");
      setDisplayOrder(editingGroup?.display_order ?? defaultOrder);
      setIsActive(editingGroup?.is_active ?? true);
      setError(null);
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = name.trim();
    const trimmedArea = area.trim();
    if (trimmedName.length < 2) {
      setError("Group name must be at least 2 characters.");
      return;
    }
    if (!trimmedArea) {
      setError("Area is required.");
      return;
    }
    if (!Number.isInteger(displayOrder) || displayOrder < 1) {
      setError("Display order must be 1 or greater.");
      return;
    }

    setError(null);
    await onSubmit({
      id: editingGroup?.id,
      name: trimmedName,
      area: trimmedArea,
      display_order: displayOrder,
      is_active: isActive,
    });
  };

  return (
    <SlideOverDrawer
      open={open}
      title={editingGroup ? "Edit Group" : "Add Group"}
      subtitle={
        editingGroup
          ? `Update ${editingGroup.name} details and ordering.`
          : "Create a sub-team, college fellowship, or regional unit."
      }
      onClose={() => {
        if (!saving) onClose();
      }}
      widthClass="sm:max-w-[480px]"
      footer={
        <>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg border border-[#E9E0D7] bg-white px-4 py-2 text-sm font-medium text-[#28241F] hover:bg-[#F6F2ED] cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="group-drawer-form"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#704B35] px-4 py-2 text-sm font-medium text-white hover:bg-[#5E3E2B] cursor-pointer disabled:opacity-65"
          >
            {saving && (
              <Win10Spinner size="sm" className="text-white" label="Saving" />
            )}
            <span>
              {saving
                ? "Saving…"
                : editingGroup
                  ? "Save Changes"
                  : "Create Group"}
            </span>
          </button>
        </>
      }
    >
      <form
        id="group-drawer-form"
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
          >
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="group-name-input"
            className="block text-xs font-medium text-[#28241F] mb-1.5"
          >
            Group Name <span className="text-red-600">*</span>
          </label>
          <input
            id="group-name-input"
            type="text"
            required
            maxLength={160}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. St Thomas Church"
            className="w-full h-10 rounded-lg border border-[#E9E0D7] bg-white px-3 text-sm text-[#28241F] placeholder:text-[#9A9086] focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="group-area-input"
              className="block text-xs font-medium text-[#28241F] mb-1.5"
            >
              Area <span className="text-red-600">*</span>
            </label>
            <input
              id="group-area-input"
              type="text"
              required
              maxLength={100}
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g. St Alphonsa Church"
              className="w-full h-10 rounded-lg border border-[#E9E0D7] bg-white px-3 text-sm text-[#28241F] placeholder:text-[#9A9086] focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
            />
          </div>

          <div>
            <label
              htmlFor="group-order-input"
              className="block text-xs font-medium text-[#28241F] mb-1.5"
            >
              Display Order
            </label>
            <input
              id="group-order-input"
              type="number"
              min={1}
              max={999}
              required
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value))}
              className="w-full h-10 rounded-lg border border-[#E9E0D7] bg-white px-3 text-sm text-[#28241F] tabular-nums focus:border-[#704B35] focus:outline-none focus:ring-2 focus:ring-[#704B35]/15"
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#E9E0D7] bg-[#FAF8F5] p-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#28241F]">Active Group</p>
            <p className="text-xs text-[#6E655D]">
              Visible on the public team directory.
            </p>
          </div>
          <input
            type="checkbox"
            aria-label="Active Group"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-[#704B35] cursor-pointer"
          />
        </div>
      </form>
    </SlideOverDrawer>
  );
}
