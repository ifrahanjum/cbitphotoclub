import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin-login");

  // Confirm the authenticated user is an active core-committee member.
  // (RLS enforces this on every query too — this is the UX-level gate.)
  const { data: member, error } = await supabase
    .from("members")
    .select("id, name, is_core_committee, status")
    .eq("auth_user_id", user.id)
    .single();
    
  console.log("LOGIN DEBUG - User ID:", user.id);
  console.log("LOGIN DEBUG - Member Data:", member);
  console.log("LOGIN DEBUG - Supabase Error:", error);

  if (!member || member.status !== "active") {
    redirect("/admin-login?error=not_authorized");
  }

  return (
    <div className="flex min-h-screen">
      <AdminSidebar memberName={member.name} isAdmin={member.is_core_committee} />
      <main id="main-content" className="flex-1 overflow-y-auto p-8">
        {children}
      </main>
    </div>
  );
}
