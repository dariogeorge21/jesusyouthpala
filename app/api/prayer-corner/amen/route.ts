import { NextResponse } from "next/server";
import { z } from "zod";
import { CMS_CACHE_TAGS, invalidateCmsTags } from "@/lib/cms/cache";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

const AmenSchema = z.object({
  id: z.string().uuid(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = AmenSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request ID." }, { status: 400 });
    }

    if (!hasSupabasePublicEnv()) {
      return NextResponse.json({ ok: true });
    }

    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase.rpc("increment_prayer_amen", {
      p_request_id: parsed.data.id,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateCmsTags([CMS_CACHE_TAGS.prayerCorner]);
    return NextResponse.json({ prayed_count: Number(data ?? 0) });
  } catch {
    return NextResponse.json(
      { error: "Failed to record prayer." },
      { status: 500 }
    );
  }
}
