import { notFound } from "next/navigation";
import { getEventByIdAdmin } from "@/lib/services/events.service";
import { getMembers, getEventTeamAssignments } from "@/lib/services/members.service";
import { getTags, getEventTagIds } from "@/lib/services/tags.service";
import { getEventAnalytics } from "@/lib/services/analytics.service";
import { EventForm } from "@/components/admin/event-form";
import { EventTagPicker } from "@/components/admin/event-tag-picker";
import { TeamAssignments } from "@/components/admin/team-assignments";
import { DeleteEventButton } from "@/components/admin/delete-event-button";
import { StatCard } from "@/components/admin/stat-card";
import { formatBytes } from "@/lib/utils";
import { requireAdmin } from "@/lib/auth/require-admin";

interface EditEventPageProps {
  params: Promise<{ eventId: string }>;
}

export default async function EditEventPage({ params }: EditEventPageProps) {
  await requireAdmin();
  const { eventId } = await params;
  const event = await getEventByIdAdmin(eventId);
  if (!event) notFound();

  const [members, assignments, allTags, eventTagIds, analytics] = await Promise.all([
    getMembers(),
    getEventTeamAssignments(eventId),
    getTags(),
    getEventTagIds(eventId),
    getEventAnalytics(eventId),
  ]);

  return (
    <div className="max-w-4xl space-y-10">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">{event.title}</h1>
        <DeleteEventButton eventId={event.id} eventTitle={event.title} />
      </div>

      {analytics && (
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Photos" value={analytics.total_photos} />
          <StatCard label="Views" value={analytics.total_views} />
          <StatCard label="Downloads" value={analytics.total_downloads} />
          <StatCard label="Storage" value={formatBytes(analytics.storage_bytes)} />
        </section>
      )}

      <section>
        <EventForm
          event={event}
          submitLabel="Save changes"
        />
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-medium">Tags</h2>
        <EventTagPicker eventId={event.id} allTags={allTags} initialTagIds={eventTagIds} />
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-medium">Team &amp; Core Committee</h2>
        <TeamAssignments eventId={event.id} members={members} assignments={assignments} />
      </section>
    </div>
  );
}
