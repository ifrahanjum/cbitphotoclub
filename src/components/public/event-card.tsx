"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Calendar, MapPin } from "lucide-react";
import type { Event } from "@/types/database";
import { Badge } from "@/components/ui/badge";

export function EventCard({ event, priority }: { event: Event; priority?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.5 }}
    >
      <Link
        href={`/gallery/${event.id}`}
        className="group block overflow-hidden rounded-lg border border-border bg-card"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {event.cover_photo_url ? (
            <Image
              src={event.cover_photo_url}
              alt={event.title}
              fill
              priority={priority}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No cover photo
            </div>
          )}
        </div>

        <div className="p-4">
          <h3 className="font-display text-lg font-medium tracking-tight">{event.title}</h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {event.event_date && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(event.event_date).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            )}
            {event.venue && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {event.venue}
              </span>
            )}
          </div>

          {event.category && (
            <div className="mt-3">
              <Badge>{event.category}</Badge>
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
}
