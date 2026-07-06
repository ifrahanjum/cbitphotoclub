"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/services/activity-logs.service";
import { requireCoreCommittee } from "@/lib/auth/require-admin";

export async function setPhotoPublished(photoId: string, eventId: string, isPublished: boolean) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const supabase = await createClient();
  const { error } = await supabase
    .from("photos")
    .update({ is_published: isPublished })
    .eq("id", photoId);

  if (error) throw new Error(error.message);
  revalidatePath(`/admin/gallery/${eventId}`);
  revalidatePath(`/gallery/${eventId}`);
}

export async function deletePhoto(photoId: string, eventId: string) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const supabase = await createClient();
  const { error } = await supabase.from("photos").delete().eq("id", photoId);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/gallery/${eventId}`);
  revalidatePath(`/gallery/${eventId}`);
}

export async function setCoverFromPhoto(eventId: string, photoId: string, photoUrl: string) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const supabase = await createClient();

  await supabase.from("photos").update({ is_cover: false }).eq("event_id", eventId);
  const { error: photoError } = await supabase
    .from("photos")
    .update({ is_cover: true })
    .eq("id", photoId);
  if (photoError) throw new Error(photoError.message);

  const { error: eventError } = await supabase
    .from("events")
    .update({ cover_photo_url: photoUrl })
    .eq("id", eventId);
  if (eventError) throw new Error(eventError.message);

  await logActivity("cover_changed", { eventId });
  revalidatePath(`/admin/gallery/${eventId}`);
  revalidatePath(`/gallery/${eventId}`);
  revalidatePath("/events");
}
