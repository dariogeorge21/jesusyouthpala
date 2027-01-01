import { NextResponse } from "next/server";
import { ContactMessageSchema } from "@/lib/cms/validation";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ContactMessageSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please check your form details.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (!hasSupabasePublicEnv()) {
      return NextResponse.json(
        {
          ok: true,
          id: `local-${Date.now()}`,
          fullName: parsed.data.full_name,
        },
        { status: 201 }
      );
    }

    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from("contact_messages")
      .insert({
        full_name: parsed.data.full_name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        enquiry_type: parsed.data.enquiry_type,
        message: parsed.data.message,
        status: "new",
      })
      .select("id")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Could not save your message. Please try again." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { ok: true, id: data?.id, fullName: parsed.data.full_name },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to send your message right now. Please try again." },
      { status: 500 }
    );
  }
}
