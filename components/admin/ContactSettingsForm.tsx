"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateContactSettingsAction } from "@/app/(admin)/actions";
import {
  CmsFeedbackBanner,
  type CmsFeedbackState,
} from "@/components/admin/CmsUiPrimitives";
import {
  R2ImageUploader,
  type UploadedAssetResult,
} from "@/components/admin/R2ImageUploader";
import {
  emitCrudParticles,
  snapshotElementCenter,
} from "@/components/ui/CrudParticles";
import type { ContactSettingsRecord } from "@/lib/cms/types";
import { ContactSettingsSchema } from "@/lib/cms/validation";

type FieldErrors = Partial<Record<keyof ContactSettingsRecord, string>>;

function fieldBorderClass(hasError?: string) {
  return hasError
    ? "border-red-500/80 bg-red-50/40 focus:border-red-600 focus:ring-red-200"
    : "border-primary/25 bg-soft-white focus:border-primary focus:ring-primary/20";
}

export function ContactSettingsForm({
  initialSettings,
}: {
  initialSettings: ContactSettingsRecord;
}) {
  const router = useRouter();
  const [form, setForm] = useState<ContactSettingsRecord>(initialSettings);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [feedback, setFeedback] = useState<CmsFeedbackState | null>(null);
  const [isPending, startTransition] = useTransition();
  const saveBtnRef = useRef<HTMLButtonElement | null>(null);

  const updateField = <K extends keyof ContactSettingsRecord>(
    key: K,
    value: ContactSettingsRecord[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const payload = {
      general_email: form.general_email,
      general_note: form.general_note,
      director_label: form.director_label,
      director_name: form.director_name,
      director_subtitle: form.director_subtitle,
      director_phone: form.director_phone,
      director_email: form.director_email,
      director_photo_asset_id: form.director_photo_asset_id,
      coordinator_label: form.coordinator_label,
      coordinator_name: form.coordinator_name,
      coordinator_subtitle: form.coordinator_subtitle,
      coordinator_phone: form.coordinator_phone,
      coordinator_email: form.coordinator_email,
      coordinator_photo_asset_id: form.coordinator_photo_asset_id,
      instagram_url: form.instagram_url,
      youtube_url: form.youtube_url,
      facebook_url: form.facebook_url,
      whatsapp_url: form.whatsapp_url,
    };

    const parsed = ContactSettingsSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ContactSettingsRecord | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      setFeedback({
        type: "err",
        text: parsed.error.issues[0]?.message ?? "Please fix the highlighted fields.",
      });
      return;
    }

    setErrors({});
    const origin = snapshotElementCenter(saveBtnRef.current);

    startTransition(async () => {
      const res = await updateContactSettingsAction(parsed.data);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }

      emitCrudParticles("update", origin);
      setFeedback({
        type: "ok",
        text: "Contact directory updated on the public website.",
      });
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <CmsFeedbackBanner
        feedback={feedback}
        onDismiss={() => setFeedback(null)}
      />

      {/* 1. General Enquiries */}
      <section className="rounded-deck border border-primary/20 bg-soft-white/90 p-5 sm:p-6 space-y-4">
        <div className="border-b border-primary/15 pb-3">
          <span className="font-label text-label-xs uppercase text-on-surface-muted">
            Public Section · Top Block
          </span>
          <h2 className="mt-0.5 font-title text-lg text-on-surface">
            General Enquiries
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
              General Email *
            </label>
            <input
              type="email"
              value={form.general_email}
              onChange={(e) => updateField("general_email", e.target.value)}
              placeholder="contact@jesusyouthpala.org"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.general_email)}`}
            />
            {errors.general_email && (
              <p className="mt-1 text-xs text-red-700">{errors.general_email}</p>
            )}
          </div>

          <div>
            <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
              Helper Note
            </label>
            <input
              type="text"
              value={form.general_note}
              onChange={(e) => updateField("general_note", e.target.value)}
              placeholder="Best for general questions · We usually reply within 2 days"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.general_note)}`}
            />
            {errors.general_note && (
              <p className="mt-1 text-xs text-red-700">{errors.general_note}</p>
            )}
          </div>
        </div>
      </section>

      {/* 2. Director */}
      <section className="rounded-deck border border-primary/20 bg-soft-white/90 p-5 sm:p-6 space-y-5">
        <div className="border-b border-primary/15 pb-3">
          <span className="font-label text-label-xs uppercase text-on-surface-muted">
            Public Section · Middle Card
          </span>
          <h2 className="mt-0.5 font-title text-lg text-on-surface">
            Director
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <R2ImageUploader
              module="general"
              label="Director Portrait (crop & resize)"
              enableEditor={true}
              defaultAspect="4:5"
              currentImageUrl={form.director_photo_url}
              altText={form.director_name || "Director portrait"}
              onUploaded={(asset: UploadedAssetResult) => {
                updateField("director_photo_asset_id", asset.id);
                updateField("director_photo_url", asset.public_url);
              }}
              onClear={() => {
                updateField("director_photo_asset_id", null);
                updateField("director_photo_url", null);
              }}
            />
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                Role Label *
              </label>
              <input
                type="text"
                value={form.director_label}
                onChange={(e) => updateField("director_label", e.target.value)}
                placeholder="DIRECTOR"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.director_label)}`}
              />
              {errors.director_label && (
                <p className="mt-1 text-xs text-red-700">{errors.director_label}</p>
              )}
            </div>

            <div>
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                value={form.director_name}
                onChange={(e) => updateField("director_name", e.target.value)}
                placeholder="Rev. Fr. Full Name"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.director_name)}`}
              />
              {errors.director_name && (
                <p className="mt-1 text-xs text-red-700">{errors.director_name}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                Description / Subtitle
              </label>
              <input
                type="text"
                value={form.director_subtitle}
                onChange={(e) => updateField("director_subtitle", e.target.value)}
                placeholder="Spiritual guidance & pastoral matters"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.director_subtitle)}`}
              />
              {errors.director_subtitle && (
                <p className="mt-1 text-xs text-red-700">{errors.director_subtitle}</p>
              )}
            </div>

            <div>
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                Phone *
              </label>
              <input
                type="tel"
                value={form.director_phone}
                onChange={(e) => updateField("director_phone", e.target.value)}
                placeholder="+91 98XXX XXXXX"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.director_phone)}`}
              />
              {errors.director_phone && (
                <p className="mt-1 text-xs text-red-700">{errors.director_phone}</p>
              )}
            </div>

            <div>
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                Email *
              </label>
              <input
                type="email"
                value={form.director_email}
                onChange={(e) => updateField("director_email", e.target.value)}
                placeholder="director@jesusyouthpala.org"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.director_email)}`}
              />
              {errors.director_email && (
                <p className="mt-1 text-xs text-red-700">{errors.director_email}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Zonal Coordinator */}
      <section className="rounded-deck border border-primary/20 bg-soft-white/90 p-5 sm:p-6 space-y-5">
        <div className="border-b border-primary/15 pb-3">
          <span className="font-label text-label-xs uppercase text-on-surface-muted">
            Public Section · Coordinator Card
          </span>
          <h2 className="mt-0.5 font-title text-lg text-on-surface">
            Zonal Coordinator
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <R2ImageUploader
              module="general"
              label="Coordinator Photo (optional, crop & resize)"
              enableEditor={true}
              defaultAspect="1:1"
              currentImageUrl={form.coordinator_photo_url}
              altText={form.coordinator_name || "Zonal Coordinator photo"}
              onUploaded={(asset: UploadedAssetResult) => {
                updateField("coordinator_photo_asset_id", asset.id);
                updateField("coordinator_photo_url", asset.public_url);
              }}
              onClear={() => {
                updateField("coordinator_photo_asset_id", null);
                updateField("coordinator_photo_url", null);
              }}
            />
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                Role Label *
              </label>
              <input
                type="text"
                value={form.coordinator_label}
                onChange={(e) => updateField("coordinator_label", e.target.value)}
                placeholder="ZONAL COORDINATOR"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.coordinator_label)}`}
              />
              {errors.coordinator_label && (
                <p className="mt-1 text-xs text-red-700">{errors.coordinator_label}</p>
              )}
            </div>

            <div>
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                value={form.coordinator_name}
                onChange={(e) => updateField("coordinator_name", e.target.value)}
                placeholder="Full Name"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.coordinator_name)}`}
              />
              {errors.coordinator_name && (
                <p className="mt-1 text-xs text-red-700">{errors.coordinator_name}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                Description / Subtitle
              </label>
              <input
                type="text"
                value={form.coordinator_subtitle}
                onChange={(e) => updateField("coordinator_subtitle", e.target.value)}
                placeholder="Programmes, events & joining a team"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.coordinator_subtitle)}`}
              />
              {errors.coordinator_subtitle && (
                <p className="mt-1 text-xs text-red-700">
                  {errors.coordinator_subtitle}
                </p>
              )}
            </div>

            <div>
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                Phone *
              </label>
              <input
                type="tel"
                value={form.coordinator_phone}
                onChange={(e) => updateField("coordinator_phone", e.target.value)}
                placeholder="+91 98XXX XXXXX"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.coordinator_phone)}`}
              />
              {errors.coordinator_phone && (
                <p className="mt-1 text-xs text-red-700">{errors.coordinator_phone}</p>
              )}
            </div>

            <div>
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                Email *
              </label>
              <input
                type="email"
                value={form.coordinator_email}
                onChange={(e) => updateField("coordinator_email", e.target.value)}
                placeholder="coordinator@jesusyouthpala.org"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors.coordinator_email)}`}
              />
              {errors.coordinator_email && (
                <p className="mt-1 text-xs text-red-700">{errors.coordinator_email}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Follow Along (Social Links) */}
      <section className="rounded-deck border border-primary/20 bg-soft-white/90 p-5 sm:p-6 space-y-4">
        <div className="border-b border-primary/15 pb-3">
          <span className="font-label text-label-xs uppercase text-on-surface-muted">
            Public Section · Bottom Links
          </span>
          <h2 className="mt-0.5 font-title text-lg text-on-surface">
            Follow Along
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(
            [
              ["instagram_url", "Instagram URL", "https://instagram.com/jesusyouthpala"],
              ["youtube_url", "YouTube URL", "https://youtube.com/@jesusyouthpala"],
              ["facebook_url", "Facebook URL", "https://facebook.com/jesusyouthpala"],
              ["whatsapp_url", "WhatsApp URL", "https://chat.whatsapp.com/jesusyouthpala"],
            ] as const
          ).map(([key, label, placeholder]) => (
            <div key={key}>
              <label className="block font-label text-[11px] uppercase text-on-surface-muted mb-1.5">
                {label}
              </label>
              <input
                type="url"
                value={form[key]}
                onChange={(e) => updateField(key, e.target.value)}
                placeholder={placeholder}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-on-surface outline-none focus:ring-2 transition ${fieldBorderClass(errors[key])}`}
              />
              {errors[key] && (
                <p className="mt-1 text-xs text-red-700">{errors[key]}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <button
          ref={saveBtnRef}
          type="submit"
          disabled={isPending}
          className="rounded-full bg-primary px-6 py-2.5 font-label text-xs uppercase tracking-wide text-soft-white shadow-sm hover:bg-primary/90 disabled:opacity-60 transition cursor-pointer"
        >
          {isPending ? "Saving..." : "Save Directory Details"}
        </button>
      </div>
    </form>
  );
}
