import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Event } from "@/types/database";

export default async function AdminGalleryIndexPage() {
  const supabase = await createClient();
  const { data: eventsData } = await supabase
    .from("events")
    .select("id, title, photo_count, status")
    .order("created_at", { ascending: false });

  const events = (eventsData ?? []) as Event[];

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-semibold">Gallery Management</h1>
      <div className="divide-y divide-border rounded-lg border border-border">
        {(events ?? []).map((event) => (
          <Link
            key={event.id}
            href={`/admin/gallery/${event.id}`}
            className="flex items-center justify-between px-4 py-3 text-sm hover:bg-accent/50"
          >
            <span className="font-medium">{event.title}</span>
            <span className="text-muted-foreground">
              {event.photo_count} photos · {event.status}
            </span>
          </Link>
        ))}
        {(!events || events.length === 0) && (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">No events yet.</p>
        )}
      </div>
    </div>
  );
}
