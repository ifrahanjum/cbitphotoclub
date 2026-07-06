import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

/**
 * Route-handler equivalent of the (admin)/admin/layout.tsx gate. The
 * layout only protects page navigations — API routes need their own
 * check, since they can be hit directly.
 */
export async function requireCoreCommittee() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, status: 401 as const, message: "Not signed in" };
  }

  const { data: member } = await supabase
    .from("members")
    .select("id, is_core_committee, status")
    .eq("auth_user_id", user.id)
    .single();

  if (!member || !member.is_core_committee || member.status !== "active") {
    return { ok: false as const, status: 403 as const, message: "Not an active core-committee member" };
  }

  return { ok: true as const, memberId: member.id };
}

/**
 * Server-page level guard for Admin-only routes.
 * Blocks Viewers and redirects them back to the main admin overview.
 */
export async function requireAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: member } = await supabase
    .from("members")
    .select("id, is_core_committee, status")
    .eq("auth_user_id", user.id)
    .single();

  if (!member || member.status !== "active") {
    redirect("/admin/login?error=not_authorized");
  }

  if (!member.is_core_committee) {
    redirect("/admin?error=permission_denied");
  }

  return member;
}

/**
 * Server-page level details for dashboard views.
 * Allows both Admins and Viewers, and returns their role flags.
 */
export async function getDashboardUser() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: member } = await supabase
    .from("members")
    .select("id, name, is_core_committee, status")
    .eq("auth_user_id", user.id)
    .single();

  if (!member || member.status !== "active") {
    redirect("/admin/login?error=not_authorized");
  }

  return {
    member,
    isAdmin: member.is_core_committee,
  };
}
