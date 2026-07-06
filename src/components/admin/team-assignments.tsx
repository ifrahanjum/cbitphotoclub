"use client";

import { useState, useTransition } from "react";
import { setEventTeamRole } from "@/lib/actions/team-assignments.actions";
import { cn } from "@/lib/utils";
import type { Member } from "@/types/database";

type TeamRole =
  | "photographyTeam"
  | "postProcessingTeam"
  | "photographyCoreCommittee"
  | "postProcessingCoreCommittee";

const ROLE_LABEL: Record<TeamRole, string> = {
  photographyTeam: "Photography Team",
  postProcessingTeam: "Post Processing Team",
  photographyCoreCommittee: "Photography Core Committee",
  postProcessingCoreCommittee: "Post Processing Core Committee",
};

interface TeamAssignmentsProps {
  eventId: string;
  members: Member[];
  assignments: {
    photographyTeam: string[];
    postProcessingTeam: string[];
    photographyCoreCommittee: string[];
    postProcessingCoreCommittee: string[];
  };
}

/**
 * Four independent lists, deliberately never merged into one "team" field —
 * per the spec, core committee leadership must never appear mixed in with
 * general team members, even though a person can appear in multiple lists
 * (e.g. photography team + post-processing team).
 */
export function TeamAssignments({ eventId, members, assignments }: TeamAssignmentsProps) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <RoleChecklist
        eventId={eventId}
        role="photographyCoreCommittee"
        members={members}
        initialMemberIds={assignments.photographyCoreCommittee}
      />
      <RoleChecklist
        eventId={eventId}
        role="postProcessingCoreCommittee"
        members={members}
        initialMemberIds={assignments.postProcessingCoreCommittee}
      />
      <RoleChecklist
        eventId={eventId}
        role="photographyTeam"
        members={members}
        initialMemberIds={assignments.photographyTeam}
      />
      <RoleChecklist
        eventId={eventId}
        role="postProcessingTeam"
        members={members}
        initialMemberIds={assignments.postProcessingTeam}
      />
    </div>
  );
}

function RoleChecklist({
  eventId,
  role,
  members,
  initialMemberIds,
}: {
  eventId: string;
  role: TeamRole;
  members: Member[];
  initialMemberIds: string[];
}) {
  const [selected, setSelected] = useState(new Set(initialMemberIds));
  const [isPending, startTransition] = useTransition();
  const isCoreCommitteeRole = role.includes("CoreCommittee");

  function toggle(memberId: string) {
    const next = new Set(selected);
    next.has(memberId) ? next.delete(memberId) : next.add(memberId);
    setSelected(next);
    startTransition(() => setEventTeamRole(eventId, role, Array.from(next)));
  }

  // Core committee leadership roles are only offered to members flagged
  // is_core_committee; general team roles are open to everyone active.
  const eligibleMembers = members.filter(
    (m) => m.status === "active" && (!isCoreCommitteeRole || m.is_core_committee)
  );

  return (
    <div className="rounded-lg border border-border p-4">
      <h3 className="mb-3 font-medium">{ROLE_LABEL[role]}</h3>
      <div className={cn("max-h-64 space-y-1 overflow-y-auto", isPending && "opacity-60")}>
        {eligibleMembers.length === 0 && (
          <p className="text-sm text-muted-foreground">No eligible members.</p>
        )}
        {eligibleMembers.map((member) => (
          <label
            key={member.id}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
          >
            <input
              type="checkbox"
              checked={selected.has(member.id)}
              onChange={() => toggle(member.id)}
              className="h-4 w-4 rounded border-input"
            />
            {member.name}
            <span className="text-xs text-muted-foreground">
              {member.position.replace("_", " ")}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
