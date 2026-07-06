import { createClient } from "@/lib/supabase/server";

export interface ClubAnalytics {
  total_events: number;
  total_photos: number;
  total_downloads: number;
  total_views: number;
  storage_used_bytes: number;
  active_members: number;
  active_core_committee: number;
}

export interface EventAnalyticsRow {
  event_id: string;
  title: string;
  total_photos: number;
  total_views: number;
  total_downloads: number;
  storage_bytes: number;
  last_sync: string | null;
  upload_date: string;
  photography_cc_count: number;
  photography_team_count: number;
  pp_cc_count: number;
  pp_team_count: number;
}

export async function getClubAnalytics(): Promise<ClubAnalytics | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("club_analytics").select("*").single();
  if (error) return null;
  return data;
}

export async function getEventAnalytics(eventId: string): Promise<EventAnalyticsRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("event_analytics")
    .select("*")
    .eq("event_id", eventId)
    .single();
  if (error) return null;
  return data;
}

/** Photos uploaded per month, most recent 12 months — powers the uploads trend chart. */
export async function getMonthlyUploads() {
  const supabase = await createClient();
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
  twelveMonthsAgo.setDate(1);

  const { data, error } = await supabase
    .from("photos")
    .select("created_at")
    .gte("created_at", twelveMonthsAgo.toISOString());

  if (error) throw error;

  const buckets = new Map<string, number>();
  for (let i = 0; i < 12; i++) {
    const d = new Date(twelveMonthsAgo);
    d.setMonth(d.getMonth() + i);
    buckets.set(d.toLocaleDateString(undefined, { month: "short", year: "2-digit" }), 0);
  }

  for (const photo of data ?? []) {
    const label = new Date(photo.created_at).toLocaleDateString(undefined, {
      month: "short",
      year: "2-digit",
    });
    if (buckets.has(label)) buckets.set(label, (buckets.get(label) ?? 0) + 1);
  }

  return Array.from(buckets.entries()).map(([month, count]) => ({ month, count }));
}
