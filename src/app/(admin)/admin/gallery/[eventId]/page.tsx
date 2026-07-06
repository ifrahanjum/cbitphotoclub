import { notFound } from "next/navigation";
import { getEventByIdAdmin } from "@/lib/services/events.service";
import { getPhotosForEventAdmin } from "@/lib/services/photos.service";
import { GalleryManager } from "@/components/admin/gallery-manager";
import { getDashboardUser } from "@/lib/auth/require-admin";

interface AdminGalleryEventPageProps {
  params: Promise<{ eventId: string }>;
}

export default async function AdminGalleryEventPage({ params }: AdminGalleryEventPageProps) {
  const { isAdmin } = await getDashboardUser();
  const { eventId } = await params;
  const event = await getEventByIdAdmin(eventId);
  if (!event) notFound();

  const photos = await getPhotosForEventAdmin(eventId);

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl font-semibold">{event.title}</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        {photos.length} photos · {isAdmin ? "unpublish anything that shouldn't go live yet, and pick a cover." : "viewing published and unpublished event photos."}
      </p>
      <GalleryManager eventId={eventId} photos={photos} isAdmin={isAdmin} />
    </div>
  );
}
