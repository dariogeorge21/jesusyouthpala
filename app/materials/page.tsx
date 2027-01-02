import type { Metadata } from "next";
import { HeroHeader } from "@/components/hero/HeroHeader";
import { SkeletonHandoff } from "@/components/motion/SkeletonHandoff";
import { MaterialsLibraryView } from "@/components/prayer/MaterialsLibraryView";
import { FooterSection } from "@/components/sections/FooterSection";
import { getPublishedMaterials } from "@/lib/cms/queries";

export const metadata: Metadata = {
  title: "Materials & Formation Resources — Jesus Youth Pala",
  description:
    "Browse formation guides, PDFs, visual materials, and resources curated by the Jesus Youth Pala Intercession Team and Council.",
};

export default async function MaterialsPage() {
  const materials = await getPublishedMaterials();

  return (
    <div className="min-h-screen gallery-page-bg text-on-surface overflow-x-clip relative">
      <HeroHeader />
      <SkeletonHandoff>
        <MaterialsLibraryView materials={materials} />
      </SkeletonHandoff>
      <FooterSection />
    </div>
  );
}
