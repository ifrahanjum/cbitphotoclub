"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { Star, Eye, EyeOff, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setPhotoPublished, deletePhoto, setCoverFromPhoto } from "@/lib/actions/photos.actions";
import type { Photo } from "@/types/database";

export function GalleryManager({
  eventId,
  photos: initial,
  isAdmin,
}: {
  eventId: string;
  photos: Photo[];
  isAdmin: boolean;
}) {
  const [photos, setPhotos] = useState(initial);
  const [isPending, startTransition] = useTransition();

  function togglePublish(photo: Photo) {
    const next = !photo.is_published;
    setPhotos((prev) => prev.map((p) => (p.id === photo.id ? { ...p, is_published: next } : p)));
    startTransition(() => setPhotoPublished(photo.id, eventId, next));
  }

  function makeCover(photo: Photo) {
    setPhotos((prev) => prev.map((p) => ({ ...p, is_cover: p.id === photo.id })));
    startTransition(() => setCoverFromPhoto(eventId, photo.id, photo.thumbnail_url ?? photo.full_url ?? ""));
  }

  function remove(photo: Photo) {
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    startTransition(() => deletePhoto(photo.id, eventId));
  }

  if (photos.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No photos yet — sync this event's Drive folder from the Drive tab first.
      </p>
    );
  }

  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5", isPending && "opacity-90")}>
      {photos.map((photo) => (
        <div
          key={photo.id}
          className={cn(
            "group relative aspect-square overflow-hidden rounded-md border",
            photo.is_cover ? "border-primary" : "border-border",
            !photo.is_published && "opacity-50"
          )}
        >
          <Image
            src={photo.thumbnail_url ?? photo.full_url ?? ""}
            alt={photo.filename}
            fill
            sizes="200px"
            className="object-cover"
          />

          {!photo.is_published && (
            <div className="absolute left-2 top-2 z-10 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              Draft
            </div>
          )}
          {photo.is_cover && (
            <div className="absolute right-2 top-2 z-10 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
              Cover
            </div>
          )}

          {isAdmin && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 opacity-0 transition-opacity group-hover:opacity-100">
              <Button size="icon" variant="ghost" className="text-white" onClick={() => togglePublish(photo)}>
                {photo.is_published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </Button>
              <Button size="icon" variant="ghost" className="text-white" onClick={() => makeCover(photo)}>
                <Star className={photo.is_cover ? "h-4 w-4 fill-current" : "h-4 w-4"} />
              </Button>
              <Button size="icon" variant="ghost" className="text-white" onClick={() => remove(photo)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
