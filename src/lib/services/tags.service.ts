import { createClient } from "@/lib/supabase/server";
import type { Tag } from "@/types/database";

export async function getTags(): Promise<Tag[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tags")
    .select("*")
    .order("usage_count", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getEventTagIds(eventId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("event_tags").select("tag_id").eq("event_id", eventId);
  if (error) throw error;
  return (data ?? []).map((r: any) => r.tag_id);
}
