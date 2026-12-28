import type { Metadata } from "next";
import { HeroHeader } from "@/components/hero/HeroHeader";
import { FooterSection } from "@/components/sections/FooterSection";
import { TeamPageView } from "@/components/team/TeamPageView";
import { TEAM_DATA } from "@/data/teams/intercession-team/data";
import { getTeamPageWithGroupsAndMembers } from "@/lib/cms/queries";

export const metadata: Metadata = {
  title: `${TEAM_DATA.fullName} — Jesus Youth Pala`,
  description: TEAM_DATA.tagline,
};

export default async function IntercessionTeamPage() {
  const data = await getTeamPageWithGroupsAndMembers(TEAM_DATA.slug, TEAM_DATA);
  return (
    <div className="min-h-screen editorial-bg text-on-surface overflow-x-clip relative">
      <HeroHeader />
      <TeamPageView data={data} />
      <FooterSection />
    </div>
  );
}
