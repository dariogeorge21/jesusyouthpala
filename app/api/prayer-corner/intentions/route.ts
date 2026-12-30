import { NextResponse } from "next/server";
import { CMS_CACHE_TAGS, invalidateCmsTags } from "@/lib/cms/cache";
import { PublicPrayerIntentionSchema } from "@/lib/cms/validation";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = PublicPrayerIntentionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid prayer request payload.",
        },
        { status: 400 }
      );
    }

    if (!hasSupabasePublicEnv()) {
      return NextResponse.json({
        intention: {
          id: `local-${Date.now()}`,
          author_name: parsed.data.author_name || "Anonymous",
          request_text: parsed.data.request_text,
          visibility: parsed.data.visibility,
          is_approved: true,
          prayed_count: 1,
          created_at: new Date().toISOString(),
        },
      });
    }

    const supabase = createPublicSupabaseClient();
    const authorName = parsed.data.author_name?.trim() || "Anonymous";

    const { data, error } = await supabase
      .from("prayer_requests")
      .insert({
        author_name: authorName,
        request_text: parsed.data.request_text,
        visibility: parsed.data.visibility,
        is_approved: parsed.data.visibility === "public",
        prayed_count: 1,
      })
      .select(
        "id, author_name, request_text, visibility, is_approved, prayed_count, created_at"
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (parsed.data.visibility === "public") {
      invalidateCmsTags([CMS_CACHE_TAGS.prayerCorner]);
    }

    return NextResponse.json({ intention: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit prayer request." },
      { status: 500 }
    );
  }
}
