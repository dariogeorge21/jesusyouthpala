import { redirect } from "next/navigation";
import { ContactsManager } from "@/components/admin/ContactsManager";
import { CmsContentCrossfade } from "@/components/admin/CmsUiPrimitives";
import { isSuperAdmin, requireAdminPageSession } from "@/lib/auth/rbac";
import { getPrimaryWorkspacePath } from "@/lib/auth/workspaces";
import type { ContactMessageRecord } from "@/lib/cms/types";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function CouncilContactsPage() {
  const session = await requireAdminPageSession();
  if (!isSuperAdmin(session)) {
    redirect(getPrimaryWorkspacePath(session));
  }

  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <CmsContentCrossfade>
      <ContactsManager initialMessages={(data ?? []) as ContactMessageRecord[]} />
    </CmsContentCrossfade>
  );
}
