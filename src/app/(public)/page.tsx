import { getPublishedEvents } from "@/lib/services/events.service";
import { HomeHero } from "@/components/public/home-hero";
import { HomeServiceSummary } from "@/components/public/home-service-summary";
import { HomeServices } from "@/components/public/home-services";
import { HomeAbout } from "@/components/public/home-about";
import { HomeWorks } from "@/components/public/home-works";
import { HomeLeadership } from "@/components/public/home-leadership";
import { HomeContactSummary } from "@/components/public/home-contact-summary";
import { HomeContact } from "@/components/public/home-contact";

export const revalidate = 60;

export default async function HomePage() {
  // Fetch the 6 most recent published events from Supabase
  const recentEvents = await getPublishedEvents().then((events) => events.slice(0, 6));

  return (
    <div className="relative w-full min-h-screen overflow-x-hidden bg-white dark:bg-black transition-colors duration-500">
      <HomeHero />
      <HomeServiceSummary />
      <HomeServices />
      <HomeAbout />
      {recentEvents.length > 0 && <HomeWorks events={recentEvents} />}
      <HomeLeadership />
      <HomeContactSummary />
      <HomeContact />
    </div>
  );
}
