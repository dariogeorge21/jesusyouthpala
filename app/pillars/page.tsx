import type { Metadata } from "next";
import { HeroHeader } from "@/components/hero/HeroHeader";
import { SixPillarsView } from "@/components/pillars/SixPillarsView";
import { FooterSection } from "@/components/sections/FooterSection";

export const metadata: Metadata = {
  title: "The Six Pillars — Jesus Youth Pala",
  description:
    "Prayer, the Word, the Sacraments, fellowship, mission and love for the poor: six foundations on which every Jesus Youth builds a meaningful, joyful life with Christ.",
};

export default function SixPillarsPage() {
  return (
    <div className="min-h-screen editorial-bg text-on-surface overflow-x-clip relative">
      <HeroHeader />
      <SixPillarsView />
      <FooterSection />
    </div>
  );
}
