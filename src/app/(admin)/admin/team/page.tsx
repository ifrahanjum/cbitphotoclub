import Link from "next/link";
import { Plus } from "lucide-react";
import { getMembers } from "@/lib/services/members.service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth/require-admin";

export default async function AdminTeamPage() {
  await requireAdmin();
  const members = await getMembers();

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">Team</h1>
        <Link href="/admin/team/new">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            New member
          </Button>
        </Link>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Position</th>
              <th className="px-4 py-3 font-medium">Department</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Core Committee</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} className="border-b border-border last:border-0 hover:bg-accent/50">
                <td className="px-4 py-3">
                  <Link href={`/admin/team/${member.id}/edit`} className="font-medium hover:underline">
                    {member.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {member.position.replace("_", " ")}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{member.department ?? "—"}</td>
                <td className="px-4 py-3">
                  <Badge>{member.status}</Badge>
                </td>
                <td className="px-4 py-3">{member.is_core_committee ? "Yes" : "—"}</td>
              </tr>
            ))}
            {members.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No members yet — add the first one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
