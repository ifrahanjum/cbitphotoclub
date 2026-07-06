"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/services/activity-logs.service";
import { requireCoreCommittee } from "@/lib/auth/require-admin";

type TeamRole =
  | "photographyTeam"
  | "postProcessingTeam"
  | "photographyCoreCommittee"
  | "postProcessingCoreCommittee";

const TABLE_BY_ROLE: Record<TeamRole, string> = {
  photographyTeam: "event_photography_team",
  postProcessingTeam: "event_post_processing_team",
  photographyCoreCommittee: "event_photography_core_committee",
  postProcessingCoreCommittee: "event_post_processing_core_committee",
};

/**
 * Fully replaces the member list for one role on one event (simplest
 * correct semantics for a checkbox-list UI — diffing add/remove would only
 * save a handful of round trips at club scale).
 */
export async function setEventTeamRole(eventId: string, role: TeamRole, memberIds: string[]) {
  const auth = await requireCoreCommittee();
  if (!auth.ok) throw new Error(auth.message);

  const table = TABLE_BY_ROLE[role];
  const supabase = await createClient();

  const { error: deleteError } = await supabase.from(table).delete().eq("event_id", eventId);
  if (deleteError) throw new Error(deleteError.message);

  if (memberIds.length > 0) {
    const { error: insertError } = await supabase
      .from(table)
      .insert(memberIds.map((member_id) => ({ event_id: eventId, member_id })));
    if (insertError) throw new Error(insertError.message);
  }

  const isCoreCommitteeRole = role.includes("CoreCommittee");
  await logActivity(isCoreCommitteeRole ? "core_committee_updated" : "team_updated", {
    eventId,
    metadata: { role, memberCount: memberIds.length },
  });

  revalidatePath(`/admin/events/${eventId}/edit`);
}
