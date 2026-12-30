import { NextResponse } from "next/server";
import { z } from "zod";
import { CMS_CACHE_TAGS, invalidateCmsTags } from "@/lib/cms/cache";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

const RosaryIncrementSchema = z.object({
  delta: z.number().int().min(1).max(10).default(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = RosaryIncrementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid delta." }, { status: 400 });
    }

    if (!hasSupabasePublicEnv()) {
      return NextResponse.json({ ok: true });
    }

    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase.rpc("increment_rosary_count", {
      p_delta: parsed.data.delta,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateCmsTags([CMS_CACHE_TAGS.prayerCorner]);
    return NextResponse.json({ rosary_global_count: Number(data ?? 0) });
  } catch {
    return NextResponse.json(
      { error: "Failed to increment rosary count." },
      { status: 500 }
    );
  }
}
