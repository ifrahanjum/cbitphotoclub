import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Event } from "@/types/database";
import { getDashboardUser } from "@/lib/auth/require-admin";

const STATUS_STYLE: Record<Event["status"], string> = {
  draft: "text-amber-500 border-amber-500/40",
  published: "text-emerald-500 border-emerald-500/40",
  archived: "text-muted-foreground",
};

export default async function AdminEventsPage() {
  const { isAdmin } = await getDashboardUser();
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">Events</h1>
        {isAdmin && (
          <Link href="/admin/events/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              New event
            </Button>
          </Link>
        )}
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Department</th>
              <th className="px-4 py-3 font-medium">Photos</th>
              <th className="px-4 py-3 font-medium">Views</th>
              <th className="px-4 py-3 font-medium">Downloads</th>
            </tr>
          </thead>
          <tbody>
            {(events ?? []).map((event: Event) => (
              <tr key={event.id} className="border-b border-border last:border-0 hover:bg-accent/50">
                <td className="px-4 py-3">
                  <Link
                    href={isAdmin ? `/admin/events/${event.id}/edit` : `/admin/gallery/${event.id}`}
                    className="font-medium hover:underline"
                  >
                    {event.title}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Badge className={STATUS_STYLE[event.status]}>{event.status}</Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{event.department ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{event.photo_count}</td>
                <td className="px-4 py-3 text-muted-foreground">{event.view_count}</td>
                <td className="px-4 py-3 text-muted-foreground">{event.download_count}</td>
              </tr>
            ))}
            {(!events || events.length === 0) && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No events yet — create the first one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
