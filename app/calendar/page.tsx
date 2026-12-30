import type { Metadata } from "next";
import { HeroHeader } from "@/components/hero/HeroHeader";
import { SkeletonHandoff } from "@/components/motion/SkeletonHandoff";
import { CalendarView } from "@/components/calendar/CalendarView";
import { FooterSection } from "@/components/sections/FooterSection";
import { adaptGatheringsForCalendar } from "@/lib/cms/adapters";
import { getPublishedGatherings, getPublishedTeams } from "@/lib/cms/queries";

export const metadata: Metadata = {
  title: "Gatherings (Weekly Schedule) — Jesus Youth Pala",
  description:
    "Every gathering, every day at Jesus Youth Pala. Find your team, your time and your place, and come as you are.",
};

export default async function CalendarPage() {
  const [gatherings, teams] = await Promise.all([
    getPublishedGatherings(),
    getPublishedTeams(),
  ]);

  const calendarDays = adaptGatheringsForCalendar(gatherings);
  const teamFilters = Array.from(
    new Set([
      ...teams.map((t) => t.name),
      ...gatherings.map((g) => g.team_name ?? g.conducted_by),
    ])
  ).filter(Boolean);

  return (
    <div className="min-h-screen editorial-bg text-on-surface overflow-x-clip relative">
      <HeroHeader />
      <SkeletonHandoff>
        <CalendarView days={calendarDays} teamFilters={teamFilters} />
      </SkeletonHandoff>
      <FooterSection />
    </div>
  );
}
