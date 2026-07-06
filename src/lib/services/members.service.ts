import { createClient } from "@/lib/supabase/server";
import type { Member, Event } from "@/types/database";

export type CoverageEvent = Pick<Event, "id" | "title" | "slug" | "event_date" | "status">;

export interface MemberEventCoverage {
  photography: CoverageEvent[];
  postProcessing: CoverageEvent[];
}

export async function getMembers(): Promise<Member[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("members").select("*").order("name");
  if (error) throw error;
  return data ?? [];
}

export async function getMemberById(id: string): Promise<Member | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("members").select("*").eq("id", id).single();
  if (error) return null;
  return data;
}

/** Events a member belongs to, split by Photography Team vs. Post Processing Team. */
export async function getMemberEventCoverage(memberId: string): Promise<MemberEventCoverage> {
  const supabase = await createClient();

  const eventFields = "id, title, slug, event_date, status";

  const [photography, postProcessing] = await Promise.all([
    supabase
      .from("event_photography_team")
      .select(`events(${eventFields})`)
      .eq("member_id", memberId),
    supabase
      .from("event_post_processing_team")
      .select(`events(${eventFields})`)
      .eq("member_id", memberId),
  ]);

  const toEvents = (rows: { events: CoverageEvent | CoverageEvent[] | null }[] | null) =>
    (rows ?? [])
      .flatMap((r) => (Array.isArray(r.events) ? r.events : r.events ? [r.events] : []))
      .sort((a, b) => (b.event_date ?? "").localeCompare(a.event_date ?? ""));

  return {
    photography: toEvents(photography.data as never),
    postProcessing: toEvents(postProcessing.data as never),
  };
}

/** Members currently assigned across an event's four team/CC roles. */
export async function getEventTeamAssignments(eventId: string) {
  const supabase = await createClient();

  const [photographyTeam, ppTeam, photographyCC, ppCC] = await Promise.all([
    supabase.from("event_photography_team").select("member_id").eq("event_id", eventId),
    supabase.from("event_post_processing_team").select("member_id").eq("event_id", eventId),
    supabase.from("event_photography_core_committee").select("member_id").eq("event_id", eventId),
    supabase.from("event_post_processing_core_committee").select("member_id").eq("event_id", eventId),
  ]);

  return {
    photographyTeam: (photographyTeam.data ?? []).map((r: any) => r.member_id),
    postProcessingTeam: (ppTeam.data ?? []).map((r: any) => r.member_id),
    photographyCoreCommittee: (photographyCC.data ?? []).map((r: any) => r.member_id),
    postProcessingCoreCommittee: (ppCC.data ?? []).map((r: any) => r.member_id),
  };
}
