"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import { requireCoreCommittee } from "@/lib/auth/require-admin";

export async function createTag(name: string) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const supabase = await createClient();
  const { error } = await supabase.from("tags").insert({ name: name.trim() });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/tags");
}

export async function deleteTag(tagId: string) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const supabase = await createClient();
  const { error } = await supabase.from("tags").delete().eq("id", tagId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/tags");
}

export async function setEventTags(eventId: string, tagIds: string[]) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const supabase = await createClient();

  const { error: deleteError } = await supabase.from("event_tags").delete().eq("event_id", eventId);
  if (deleteError) throw new Error(deleteError.message);

  if (tagIds.length > 0) {
    const { error: insertError } = await supabase
      .from("event_tags")
      .insert(tagIds.map((tag_id) => ({ event_id: eventId, tag_id })));
    if (insertError) throw new Error(insertError.message);

    await Promise.all(
      tagIds.map((tagId) =>
        supabase.rpc("increment_tag_usage" as never, { p_tag_id: tagId } as never)
      )
    );
  }

  revalidatePath(`/admin/events/${eventId}/edit`);
}

// Exported for potential reuse by an "add tag inline" control in the event form.
export const suggestSlugFromTagName = slugify;
