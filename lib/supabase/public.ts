import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "./env";

/**
 * Cookie-free Supabase client safe inside Next.js 16 `'use cache'` scopes
 * for reading publicly visible CMS records.
 */
export function createPublicSupabaseClient() {
  const { url, anonKey } = getSupabasePublicEnv();
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
