import type { Metadata } from "next";
import { getPublishedEvents } from "@/lib/services/events.service";
import { EmptyState } from "@/components/shared/empty-state";
import { TimelineClient } from "@/components/public/timeline-client";

export const metadata: Metadata = {
  title: "Timeline",
  description: "Every CPC event in chronological order.",
};

// No per-request side effects, safe to cache and regenerate periodically.
export const revalidate = 60;

export default async function TimelinePage() {
  const events = await getPublishedEvents();

  return (
    <div className="container py-12">
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Timeline</h1>
      <p className="mt-2 max-w-md text-muted-foreground">
        Every CPC event in one place — swipe or scroll to browse, grouped by academic year and month.
      </p>

      {events.length === 0 ? (
        <EmptyState title="No events yet" description="Published events will appear here." />
      ) : (
        <TimelineClient events={events} />
      )}
    </div>
  );
}
