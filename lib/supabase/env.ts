export function hasSupabasePublicEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}

export function hasSupabaseAdminEnv(): boolean {
  return Boolean(
    hasSupabasePublicEnv() && process.env.SUPABASE_SECRET_KEY
  );
}

export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variables."
    );
  }
  return { url, anonKey };
}

export function getSupabaseAdminEnv() {
  const { url } = getSupabasePublicEnv();
  const serviceRoleKey = process.env.SUPABASE_SECRET_KEY;
  if (!serviceRoleKey) {
    throw new Error("Missing SUPABASE_SECRET_KEY environment variable.");
  }
  return { url, serviceRoleKey };
}
