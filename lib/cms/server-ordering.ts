import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  applyDeleteOrder,
  applyInsertOrder,
  type OrderedEntity,
} from "@/lib/cms/ordering";

export type OrderedCmsTable =
  | "teams"
  | "team_groups"
  | "team_members"
  | "prayers"
  | "materials"
  | "gallery_items"
  | "activities"
  | "announcements";

interface RebalanceParams {
  admin: SupabaseClient;
  table: OrderedCmsTable;
  targetId: string;
  requestedOrder?: number | null;
  mode: "upsert" | "delete";
  teamId?: string | null;
  groupId?: string | null;
}

/**
 * Rebalances `display_order` sequentially (1..N) inside a single PostgreSQL
 * transaction via `cms_rebalance_order` RPC (with advisory locking).
 * Falls back to application-level sequential updates if the RPC has not yet
 * been applied to the remote Supabase instance.
 */
export async function rebalanceOrderInDb({
  admin,
  table,
  targetId,
  requestedOrder = null,
  mode,
  teamId = null,
  groupId = null,
}: RebalanceParams): Promise<void> {
  const { error } = await admin.rpc("cms_rebalance_order", {
    p_table: table,
    p_target_id: targetId,
    p_requested_order: requestedOrder,
    p_mode: mode,
    p_team_id: teamId,
    p_group_id: groupId,
  });

  if (!error) return;

  // Fallback only if RPC function does not exist yet in the live database
  if (error.code !== "PGRST202" && error.code !== "42883") {
    throw new Error(error.message);
  }

  let query = admin
    .from(table)
    .select("id, display_order")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (table === "team_groups" && teamId) {
    query = query.eq("team_id", teamId);
  } else if (table === "team_members" && teamId) {
    query = query.eq("team_id", teamId);
    query = groupId ? query.eq("group_id", groupId) : query.is("group_id", null);
  }

  const { data: rows, error: fetchError } = await query;
  if (fetchError) throw new Error(fetchError.message);

  const existing = (rows ?? []) as OrderedEntity[];
  const rebalanced =
    mode === "delete"
      ? applyDeleteOrder(existing, targetId)
      : applyInsertOrder(
          existing,
          { id: targetId, display_order: requestedOrder ?? existing.length + 1 },
          requestedOrder
        );

  const existingMap = new Map(existing.map((r) => [r.id, r.display_order]));
  const changed = rebalanced.filter(
    (row) => existingMap.get(row.id) !== row.display_order
  );

  for (const row of changed) {
    const { error: updError } = await admin
      .from(table)
      .update({ display_order: row.display_order })
      .eq("id", row.id);
    if (updError) throw new Error(updError.message);
  }
}
