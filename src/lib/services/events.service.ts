import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import type { Event, PublicEventTeamMember } from "@/types/database";

/**
 * Data-access layer for events. Keeping Supabase queries behind a service
 * module (rather than calling supabase-js directly from components) means
 * the query shape can change, be cached, or be swapped for another backend
 * without touching UI code.
 *
 * Public-facing reads use the cookie-free public client (see
 * lib/supabase/public.ts) so these routes can actually benefit from
 * `export const revalidate`; admin reads use the session-aware client so
 * RLS can tell core-committee members apart from anonymous visitors.
 */

export async function getPublishedEvents(filters?: {
  department?: string;
  venue?: string;
  academicYear?: string;
  category?: string;
  organizingClub?: string;
  /** Calendar month, 1-12, independent of year. */
  month?: number;
  search?: string;
}): Promise<Event[]> {
  const supabase = createPublicClient();
  let query = supabase
    .from("events")
    .select("*")
    .eq("status", "published")
    .order("event_date", { ascending: false });

  if (filters?.department) query = query.eq("department", filters.department);
  if (filters?.venue) query = query.eq("venue", filters.venue);
  if (filters?.academicYear) query = query.eq("academic_year", filters.academicYear);
  if (filters?.category) query = query.eq("category", filters.category);
  if (filters?.organizingClub) query = query.eq("organizing_club", filters.organizingClub);
  if (filters?.month) query = query.eq("event_month", filters.month);
  if (filters?.search) query = query.ilike("title", `%${filters.search}%`);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function getEventBySlug(slug: string): Promise<Event | null> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .single();

  if (error) return null;
  return data;
}

export async function getEventById(id: string): Promise<Event | null> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .eq("status", "published")
    .single();

  if (error) return null;
  return data;
}

/** Admin variant — no status filter; relies on RLS (core-committee only) to gate drafts/archived. */
export async function getEventByIdAdmin(id: string): Promise<Event | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("events").select("*").eq("id", id).single();
  if (error) return null;
  return data;
}

/** Distinct filter values for the events search/filter bar. */
export async function getEventFilterOptions() {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("events")
    .select("department, venue, academic_year, category, organizing_club")
    .eq("status", "published");

  if (error) throw error;

  const dedupe = (values: (string | null)[]) =>
    Array.from(new Set(values.filter((v): v is string => Boolean(v)))).sort();

  return {
    departments: dedupe((data ?? []).map((e: any) => e.department)),
    venues: dedupe((data ?? []).map((e: any) => e.venue)),
    academicYears: dedupe((data ?? []).map((e: any) => e.academic_year)).reverse(),
    categories: dedupe((data ?? []).map((e: any) => e.category)),
    organizingClubs: dedupe((data ?? []).map((e: any) => e.organizing_club)),
  };
}

/**
 * Photography Team / Post Processing Team / Core Committee names for the
 * public event details page. Goes through the `get_event_team_public`
 * SECURITY DEFINER RPC (migration 0006) rather than reading `members` or the
 * team junction tables directly — those stay admin-only under RLS so
 * anonymous visitors never see email/phone/skills/status, only {name,
 * profile_photo_url, position} for the four credited roles.
 */
export async function getEventTeamPublic(eventId: string): Promise<PublicEventTeamMember[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc(
    "get_event_team_public" as never,
    { p_event_id: eventId } as never
  );
  if (error) throw error;
  return (data ?? []) as unknown as PublicEventTeamMember[];
}

/** Increments an event's view counter. Fire-and-forget from the gallery page. */
export async function incrementEventViews(eventId: string) {
  const supabase = createPublicClient();
  await supabase.rpc("increment_event_views" as never, { p_event_id: eventId } as never).select();
}
