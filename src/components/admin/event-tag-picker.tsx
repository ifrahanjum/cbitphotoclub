"use client";

import { useState, useTransition } from "react";
import { setEventTags } from "@/lib/actions/tags.actions";
import { cn } from "@/lib/utils";
import type { Tag } from "@/types/database";

export function EventTagPicker({
  eventId,
  allTags,
  initialTagIds,
}: {
  eventId: string;
  allTags: Tag[];
  initialTagIds: string[];
}) {
  const [selected, setSelected] = useState(new Set(initialTagIds));
  const [isPending, startTransition] = useTransition();

  function toggle(tagId: string) {
    const next = new Set(selected);
    next.has(tagId) ? next.delete(tagId) : next.add(tagId);
    setSelected(next);
    startTransition(() => setEventTags(eventId, Array.from(next)));
  }

  if (allTags.length === 0) {
    return <p className="text-sm text-muted-foreground">No tags yet — add some in Tags.</p>;
  }

  return (
    <div className={cn("flex flex-wrap gap-2", isPending && "opacity-60")}>
      {allTags.map((tag) => (
        <button
          key={tag.id}
          type="button"
          onClick={() => toggle(tag.id)}
          className={cn(
            "rounded-full border px-3 py-1 text-xs transition-colors",
            selected.has(tag.id)
              ? "border-foreground bg-foreground text-background"
              : "border-border text-muted-foreground hover:bg-accent"
          )}
        >
          {tag.name}
        </button>
      ))}
    </div>
  );
}
