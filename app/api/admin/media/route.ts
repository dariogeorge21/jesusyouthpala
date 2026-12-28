import { NextResponse } from "next/server";
import { AuthError, requireAdminApiSession } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    await requireAdminApiSession();
    const { searchParams } = new URL(request.url);
    const sort = searchParams.get("sort") ?? "oldest";

    const supabase = await createServerSupabaseClient();
    let query = supabase.from("media_assets").select("*");

    if (sort === "largest") {
      query = query.order("size_bytes", { ascending: false });
    } else if (sort === "newest") {
      query = query.order("created_at", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: true });
    }

    const { data, error } = await query.limit(200);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ assets: data ?? [] });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to list media assets." },
      { status: 500 }
    );
  }
}
