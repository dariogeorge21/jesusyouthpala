import { NextResponse } from "next/server";
import { getPublishedGallery } from "@/lib/cms/queries";

export async function GET() {
  const items = await getPublishedGallery();
  return NextResponse.json({ items });
}
