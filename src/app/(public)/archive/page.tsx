import type { Metadata } from "next";
import { getPublishedEvents, getEventFilterOptions } from "@/lib/services/events.service";
import { EventCard } from "@/components/public/event-card";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata: Metadata = {
  title: "Archive",
  description: "Browse CPC events by academic year.",
};

interface ArchivePageProps {
  searchParams: Promise<{ year?: string }>;
}

export default async function ArchivePage({ searchParams }: ArchivePageProps) {
  const { year } = await searchParams;
  const { academicYears } = await getEventFilterOptions();
  const activeYear = year ?? academicYears[0];
  const events = activeYear ? await getPublishedEvents({ academicYear: activeYear }) : [];

  return (
    <div className="container py-12">
      <h1 className="font-display text-4xl font-semibold tracking-tight">Archive</h1>

      <div className="mt-6 flex flex-wrap gap-2">
        {academicYears.map((y) => (
          <a
            key={y}
            href={`/archive?year=${y}`}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              y === activeYear
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:bg-accent"
            }`}
          >
            {y}
          </a>
        ))}
      </div>

      {events.length === 0 ? (
        <EmptyState title="No events for this year" description="Try a different academic year." />
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
