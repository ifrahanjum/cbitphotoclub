import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getEventById,
  incrementEventViews,
  getEventTeamPublic,
} from "@/lib/services/events.service";
import { getPhotosForEvent } from "@/lib/services/photos.service";
import { GalleryClient } from "@/components/public/gallery-client";
import { EventDetailGrid } from "@/components/public/event-detail-grid";
import { EventTeamSection } from "@/components/public/event-team-section";
import { siteConfig } from "@/config/site";

interface GalleryPageProps {
  params: Promise<{ eventId: string }>;
}

export async function generateMetadata({ params }: GalleryPageProps): Promise<Metadata> {
  const { eventId } = await params;
  const event = await getEventById(eventId);
  if (!event) return {};

  return {
    title: event.title,
    description: event.description ?? `Photos from ${event.title}`,
    alternates: { canonical: `${siteConfig.url}/gallery/${event.id}` },
    openGraph: {
      title: event.title,
      description: event.description ?? undefined,
      images: event.cover_photo_url ? [event.cover_photo_url] : undefined,
      type: "website",
    },
  };
}

export default async function GalleryPage({ params }: GalleryPageProps) {
  const { eventId } = await params;
  const event = await getEventById(eventId);
  if (!event) notFound();

  const [photos, team] = await Promise.all([
    getPhotosForEvent(eventId),
    getEventTeamPublic(eventId).catch(() => []),
  ]);

  // Fire-and-forget view increment — doesn't block the render.
  incrementEventViews(eventId).catch(() => {});

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description ?? undefined,
    startDate: event.event_date ?? undefined,
    location: event.venue
      ? { "@type": "Place", name: event.venue }
      : undefined,
    image: event.cover_photo_url ?? undefined,
    organizer: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    url: `${siteConfig.url}/gallery/${event.id}`,
  };

  return (
    <div className="container py-12">
      {/* eslint-disable-next-line react/no-danger */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="mb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {event.title}
        </h1>
        {event.description && (
          <p className="mt-2 max-w-2xl text-muted-foreground">{event.description}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {event.event_date && (
            <span>
              {new Date(event.event_date).toLocaleDateString("en-US", {
                dateStyle: "long",
              })}
            </span>
          )}
          {event.venue && <span>{event.venue}</span>}
          {event.department && <span>{event.department}</span>}
          <span>{photos.length} photos</span>
        </div>

        <div className="mt-6">
          <EventDetailGrid event={event} />
        </div>
      </header>

      <EventTeamSection team={team} />

      <div className="mt-10">
        <GalleryClient event={event} photos={photos} />
      </div>
    </div>
  );
}
