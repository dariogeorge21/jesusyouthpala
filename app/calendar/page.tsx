import type { Metadata } from "next";
import { HeroHeader } from "@/components/hero/HeroHeader";
import { CalendarView } from "@/components/calendar/CalendarView";
import { FooterSection } from "@/components/sections/FooterSection";

export const metadata: Metadata = {
  title: "Gatherings (Weekly Schedule) — Jesus Youth Pala",
  description:
    "Every gathering, every day at Jesus Youth Pala. Find your team, your time and your place, and come as you are.",
};

export default function CalendarPage() {
  return (
    <div className="min-h-screen editorial-bg text-on-surface overflow-x-clip relative">
      <HeroHeader />
      <CalendarView />
      <FooterSection />
    </div>
  );
}
