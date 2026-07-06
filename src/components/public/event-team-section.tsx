import type { EventTeamRole, PublicEventTeamMember } from "@/types/database";
import { Badge } from "@/components/ui/badge";

function byRole(members: PublicEventTeamMember[], role: EventTeamRole) {
  return members.filter((m) => m.role === role);
}

function MemberPill({ member }: { member: PublicEventTeamMember }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-sm">
      {member.name}
      {member.position !== "member" && (
        <span className="text-xs text-muted-foreground">
          · {member.position.replace("_", " ")}
        </span>
      )}
    </span>
  );
}

function TeamGroup({
  title,
  members,
}: {
  title: string;
  members: PublicEventTeamMember[];
}) {
  return (
    <div>
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      {members.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground/70">Not yet assigned</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {members.map((m) => (
            <MemberPill key={m.member_id} member={m} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Renders Photography Team / Post Processing Team unconditionally (per
 * spec), and each Core Committee group only when at least one member is
 * assigned to it.
 */
export function EventTeamSection({ team }: { team: PublicEventTeamMember[] }) {
  const photographyTeam = byRole(team, "photography_team");
  const postProcessingTeam = byRole(team, "post_processing_team");
  const photographyCC = byRole(team, "photography_core_committee");
  const postProcessingCC = byRole(team, "post_processing_core_committee");

  return (
    <section className="mt-8 rounded-lg border border-border p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold tracking-tight">Credits</h2>
        <Badge>{photographyTeam.length + postProcessingTeam.length} contributors</Badge>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <TeamGroup title="Photography Team" members={photographyTeam} />
        <TeamGroup title="Post Processing Team" members={postProcessingTeam} />

        {photographyCC.length > 0 && (
          <TeamGroup title="Photography Core Committee" members={photographyCC} />
        )}
        {postProcessingCC.length > 0 && (
          <TeamGroup title="Post Processing Core Committee" members={postProcessingCC} />
        )}
      </div>
    </section>
  );
}
