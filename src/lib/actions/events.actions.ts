"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { eventFormSchema, type EventFormValues } from "@/lib/validators/event-form";
import { logActivity } from "@/lib/services/activity-logs.service";
import { requireCoreCommittee } from "@/lib/auth/require-admin";

/**
 * All admin mutations run through the user's own Supabase session (not the
 * service-role client), so RLS's `is_core_committee_member()` check is the
 * real enforcement point here — these actions are a thin, validated layer
 * on top of that, not a substitute for it.
 */

export async function createEvent(values: EventFormValues) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const parsed = eventFormSchema.parse(values);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("events")
    .insert({
      ...parsed,
      description: parsed.description || null,
      category: parsed.category || null,
      department: parsed.department || null,
      venue: parsed.venue || null,
      academic_year: parsed.academic_year || null,
      event_date: parsed.event_date || null,
      drive_folder_id: parsed.drive_folder_id || null,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  await logActivity("event_created", { eventId: data.id, metadata: { title: parsed.title } });

  revalidatePath("/admin/events");
  redirect(`/admin/events/${data.id}/edit`);
}

export async function updateEvent(eventId: string, values: EventFormValues) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const parsed = eventFormSchema.parse(values);
  const supabase = await createClient();

  const { data: before } = await supabase.from("events").select("status").eq("id", eventId).single();

  const { error } = await supabase
    .from("events")
    .update({
      ...parsed,
      description: parsed.description || null,
      category: parsed.category || null,
      department: parsed.department || null,
      venue: parsed.venue || null,
      academic_year: parsed.academic_year || null,
      event_date: parsed.event_date || null,
      drive_folder_id: parsed.drive_folder_id || null,
    })
    .eq("id", eventId);

  if (error) throw new Error(error.message);

  if (before?.status !== "published" && parsed.status === "published") {
    await logActivity("gallery_published", { eventId, metadata: { title: parsed.title } });
  } else {
    await logActivity("event_updated", { eventId, metadata: { title: parsed.title } });
  }

  revalidatePath("/admin/events");
  revalidatePath(`/admin/events/${eventId}/edit`);
}

export async function deleteEvent(eventId: string) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const supabase = await createClient();
  const { error } = await supabase.from("events").delete().eq("id", eventId);
  if (error) throw new Error(error.message);

  await logActivity("event_deleted", { eventId });
  revalidatePath("/admin/events");
}

export async function setEventCoverPhoto(eventId: string, photoUrl: string) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const supabase = await createClient();
  const { error } = await supabase
    .from("events")
    .update({ cover_photo_url: photoUrl })
    .eq("id", eventId);

  if (error) throw new Error(error.message);

  await logActivity("cover_changed", { eventId });
  revalidatePath(`/admin/events/${eventId}/edit`);
}
