"use client";

import { useState } from "react";
import { LayoutGrid, Folder } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EventFilters } from "@/components/public/event-filters";
import { EventCard } from "@/components/public/event-card";
import { EmptyState } from "@/components/shared/empty-state";
import { EventsFolderBrowser } from "@/components/public/events-folder-browser";
import type { Event } from "@/types/database";

interface EventsPageClientProps {
  events: Event[];
  filterOptions: any;
  initialParams: any;
}

export function EventsPageClient({
  events,
  filterOptions,
  initialParams,
}: EventsPageClientProps) {
  const [viewMode, setViewMode] = useState<"grid" | "folders">("grid");

  return (
    <div className="space-y-6">
      {/* View Toggle Bar */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <span className="text-sm font-medium text-muted-foreground">
          Showing {events.length} {events.length === 1 ? "gallery" : "galleries"}
        </span>

        <div className="flex items-center gap-1 rounded-lg bg-muted p-1 border border-border">
          <Button
            variant={viewMode === "grid" ? "default" : "ghost"}
            size="sm"
            onClick={() => setViewMode("grid")}
            className="h-8 px-3 gap-2"
          >
            <LayoutGrid className="h-4 w-4" />
            Grid
          </Button>
          <Button
            variant={viewMode === "folders" ? "default" : "ghost"}
            size="sm"
            onClick={() => setViewMode("folders")}
            className="h-8 px-3 gap-2"
          >
            <Folder className="h-4 w-4" />
            Folders
          </Button>
        </div>
      </div>

      {viewMode === "grid" ? (
        <>
          <EventFilters options={filterOptions} initial={initialParams} />

          {events.length === 0 ? (
            <EmptyState
              title="No events match those filters"
              description="Try clearing a filter or searching a different term."
            />
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event, i) => (
                <EventCard key={event.id} event={event} priority={i < 3} />
              ))}
            </div>
          )}
        </>
      ) : (
        <EventsFolderBrowser events={events} />
      )}
    </div>
  );
}
