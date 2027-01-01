import { AboutPillarsSection } from "@/components/sections/AboutPillarsSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { EventsSection } from "@/components/sections/EventsSection";
import { ExploreMoreSection } from "@/components/sections/ExploreMoreSection";
import { FooterSection } from "@/components/sections/FooterSection";
import { GatheringsSection } from "@/components/sections/GatheringsSection";
import { HeroSection } from "@/components/sections/HeroSection";
import { SkeletonHandoff } from "@/components/motion/SkeletonHandoff";
import { PrayerCornerSection } from "@/components/sections/PrayerCornerSection";
import { TeamsSection } from "@/components/sections/TeamsSection";
import {
  adaptGatheringsForSection,
  adaptTeamsToItems,
} from "@/lib/cms/adapters";
import {
  getContactSettings,
  getPrayerCornerPublicData,
  getPublishedActivities,
  getPublishedAnnouncements,
  getPublishedGatherings,
  getPublishedPrayers,
  getPublishedTeams,
} from "@/lib/cms/queries";

export default async function Home() {
  const [
    teams,
    gatherings,
    activities,
    announcements,
    prayerCornerData,
    prayers,
    contactSettings,
  ] = await Promise.all([
    getPublishedTeams(),
    getPublishedGatherings(),
    getPublishedActivities(),
    getPublishedAnnouncements(),
    getPrayerCornerPublicData(),
    getPublishedPrayers(),
    getContactSettings(),
  ]);

  const teamItems = adaptTeamsToItems(teams);
  const { featured, upcoming, weeklySchedule } =
    adaptGatheringsForSection(gatherings);

  return (
    <div className="min-h-screen bg-warm-off-white text-on-surface overflow-x-clip">
      <HeroSection />
      <SkeletonHandoff>
        <AboutPillarsSection />
        <TeamsSection teams={teamItems} />
        <GatheringsSection
          featuredGathering={featured}
          upcomingGatherings={upcoming}
          weeklySchedule={weeklySchedule}
        />
        <EventsSection activities={activities} announcements={announcements} />
        <PrayerCornerSection
          settings={prayerCornerData.settings}
          intentions={prayerCornerData.intentions}
          prayers={prayers}
        />
        <ContactSection contactSettings={contactSettings} />
        <ExploreMoreSection />
        <FooterSection />
      </SkeletonHandoff>
    </div>
  );
}
