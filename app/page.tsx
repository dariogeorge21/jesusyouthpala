import { AboutPillarsSection } from "@/components/sections/AboutPillarsSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { EventsSection } from "@/components/sections/EventsSection";
import { ExploreMoreSection } from "@/components/sections/ExploreMoreSection";
import { FooterSection } from "@/components/sections/FooterSection";
import { GatheringsSection } from "@/components/sections/GatheringsSection";
import { HeroSection } from "@/components/sections/HeroSection";
import { PrayerCornerSection } from "@/components/sections/PrayerCornerSection";
import { TeamsSection } from "@/components/sections/TeamsSection";

export default function Home() {
  return (
    <div className="min-h-screen bg-warm-off-white text-on-surface overflow-x-hidden">
      <HeroSection />
      <AboutPillarsSection />
      <TeamsSection />
      <GatheringsSection />
      <EventsSection />
      <PrayerCornerSection />
      <ContactSection />
      <ExploreMoreSection />
      <FooterSection />
    </div>
  );
}
