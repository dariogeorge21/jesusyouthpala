import type { Metadata } from "next";
import { HeroHeader } from "@/components/hero/HeroHeader";
import { PrayersLibraryView } from "@/components/prayer/PrayersLibraryView";
import { FooterSection } from "@/components/sections/FooterSection";
import { getPublishedPrayers } from "@/lib/cms/queries";

export const metadata: Metadata = {
  title: "Prayers of the Church — Jesus Youth Pala",
  description:
    "Browse, read, copy, download, bookmark, and preview prayers of the Church curated by the Jesus Youth Pala Intercession Team.",
};

export default async function PrayersPage() {
  const prayers = await getPublishedPrayers();

  return (
    <div className="min-h-screen gallery-page-bg text-on-surface overflow-x-clip relative">
      <HeroHeader />
      <PrayersLibraryView prayers={prayers} />
      <FooterSection />
    </div>
  );
}
