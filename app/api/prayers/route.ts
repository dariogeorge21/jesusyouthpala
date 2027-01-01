import { NextResponse } from "next/server";
import { getPublishedPrayers } from "@/lib/cms/queries";

export async function GET() {
  const prayers = await getPublishedPrayers();
  return NextResponse.json({ prayers });
}
