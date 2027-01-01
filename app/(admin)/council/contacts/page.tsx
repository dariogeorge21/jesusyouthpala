import { redirect } from "next/navigation";
import { ContactsManager } from "@/components/admin/ContactsManager";
import { CmsContentCrossfade } from "@/components/admin/CmsUiPrimitives";
import { isSuperAdmin, requireAdminPageSession } from "@/lib/auth/rbac";
import { getPrimaryWorkspacePath } from "@/lib/auth/workspaces";
import { DEFAULT_CONTACT_SETTINGS } from "@/lib/cms/queries";
import type {
  ContactMessageRecord,
  ContactSettingsRecord,
} from "@/lib/cms/types";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function CouncilContactsPage() {
  const session = await requireAdminPageSession();
  if (!isSuperAdmin(session)) {
    redirect(getPrimaryWorkspacePath(session));
  }

  const supabase = await createServerSupabaseClient();
  const [messagesRes, settingsRes] = await Promise.all([
    supabase
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("contact_settings")
      .select(
        `
        general_email, general_note,
        director_label, director_name, director_subtitle, director_phone, director_email, director_photo_asset_id,
        coordinator_label, coordinator_name, coordinator_subtitle, coordinator_phone, coordinator_email, coordinator_photo_asset_id,
        instagram_url, youtube_url, facebook_url, whatsapp_url, updated_at,
        director_photo:director_photo_asset_id ( public_url ),
        coordinator_photo:coordinator_photo_asset_id ( public_url )
      `
      )
      .eq("id", true)
      .maybeSingle(),
  ]);

  const rawSettings = settingsRes.data;
  let initialSettings: ContactSettingsRecord = DEFAULT_CONTACT_SETTINGS;
  if (rawSettings) {
    const directorPhoto = Array.isArray(rawSettings.director_photo)
      ? rawSettings.director_photo[0]
      : rawSettings.director_photo;
    const coordinatorPhoto = Array.isArray(rawSettings.coordinator_photo)
      ? rawSettings.coordinator_photo[0]
      : rawSettings.coordinator_photo;
    initialSettings = {
      general_email:
        rawSettings.general_email ?? DEFAULT_CONTACT_SETTINGS.general_email,
      general_note:
        rawSettings.general_note ?? DEFAULT_CONTACT_SETTINGS.general_note,
      director_label:
        rawSettings.director_label ?? DEFAULT_CONTACT_SETTINGS.director_label,
      director_name:
        rawSettings.director_name ?? DEFAULT_CONTACT_SETTINGS.director_name,
      director_subtitle:
        rawSettings.director_subtitle ??
        DEFAULT_CONTACT_SETTINGS.director_subtitle,
      director_phone:
        rawSettings.director_phone ?? DEFAULT_CONTACT_SETTINGS.director_phone,
      director_email:
        rawSettings.director_email ?? DEFAULT_CONTACT_SETTINGS.director_email,
      director_photo_asset_id: rawSettings.director_photo_asset_id ?? null,
      director_photo_url: directorPhoto?.public_url ?? null,
      coordinator_label:
        rawSettings.coordinator_label ??
        DEFAULT_CONTACT_SETTINGS.coordinator_label,
      coordinator_name:
        rawSettings.coordinator_name ??
        DEFAULT_CONTACT_SETTINGS.coordinator_name,
      coordinator_subtitle:
        rawSettings.coordinator_subtitle ??
        DEFAULT_CONTACT_SETTINGS.coordinator_subtitle,
      coordinator_phone:
        rawSettings.coordinator_phone ??
        DEFAULT_CONTACT_SETTINGS.coordinator_phone,
      coordinator_email:
        rawSettings.coordinator_email ??
        DEFAULT_CONTACT_SETTINGS.coordinator_email,
      coordinator_photo_asset_id: rawSettings.coordinator_photo_asset_id ?? null,
      coordinator_photo_url: coordinatorPhoto?.public_url ?? null,
      instagram_url: rawSettings.instagram_url ?? "",
      youtube_url: rawSettings.youtube_url ?? "",
      facebook_url: rawSettings.facebook_url ?? "",
      whatsapp_url: rawSettings.whatsapp_url ?? "",
      updated_at: rawSettings.updated_at ?? null,
    };
  }

  return (
    <CmsContentCrossfade>
      <ContactsManager
        initialMessages={(messagesRes.data ?? []) as ContactMessageRecord[]}
        initialSettings={initialSettings}
      />
    </CmsContentCrossfade>
  );
}
