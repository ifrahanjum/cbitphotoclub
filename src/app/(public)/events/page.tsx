import { Suspense } from "react";
import type { Metadata } from "next";
import { getPublishedEvents, getEventFilterOptions } from "@/lib/services/events.service";
import { EventsPageClient } from "@/components/public/events-page-client";
import { EventGridSkeleton } from "@/components/public/event-grid-skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { SyncButton } from "@/components/public/sync-button";

export const metadata: Metadata = {
  title: "Events",
  description: "Browse every CPC Photography Club event and its gallery.",
};

interface EventsPageProps {
  searchParams: Promise<{
    q?: string;
    department?: string;
    venue?: string;
    year?: string;
    category?: string;
    club?: string;
    month?: string;
  }>;
}

export default function EventsPage(props: EventsPageProps) {
  return (
    <div className="container py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight">Events</h1>
          <p className="mt-2 text-muted-foreground">
            Every gallery the club has published, searchable and filterable.
          </p>
        </div>
        <SyncButton />
      </div>

      <Suspense fallback={<EventGridSkeleton />}>
        <EventsResults searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function EventsResults({ searchParams }: EventsPageProps) {
  const params = await searchParams;

  const month = params.month ? Number(params.month) : undefined;

  const [events, filterOptions] = await Promise.all([
    getPublishedEvents({
      search: params.q,
      department: params.department,
      venue: params.venue,
      academicYear: params.year,
      category: params.category,
      organizingClub: params.club,
      month: Number.isInteger(month) && month! >= 1 && month! <= 12 ? month : undefined,
    }),
    getEventFilterOptions(),
  ]);

  return (
    <EventsPageClient
      events={events}
      filterOptions={filterOptions}
      initialParams={params}
    />
  );
}
