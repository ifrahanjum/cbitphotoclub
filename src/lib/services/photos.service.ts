import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import type { Photo } from "@/types/database";

export async function getPhotosForEvent(eventId: string): Promise<Photo[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("photos")
    .select("*")
    .eq("event_id", eventId)
    .eq("is_published", true)
    .order("taken_at", { ascending: true, nullsFirst: false });

  if (error) throw error;
  return data ?? [];
}

/** Admin variant — includes unpublished photos; RLS restricts this to core-committee members. */
export async function getPhotosForEventAdmin(eventId: string): Promise<Photo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("photos")
    .select("*")
    .eq("event_id", eventId)
    .order("taken_at", { ascending: true, nullsFirst: false });

  if (error) throw error;
  return data ?? [];
}

export async function incrementPhotoViews(photoId: string) {
  const supabase = createPublicClient();
  await supabase.rpc("increment_photo_views" as never, { p_photo_id: photoId } as never);
}
