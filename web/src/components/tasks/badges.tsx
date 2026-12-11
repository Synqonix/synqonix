import { UsersRound } from "lucide-react";
import { Avatar as TileAvatar } from "@/components/ui/avatar";
import { PriorityGlyph, TypeGlyph } from "@/components/ui/glyphs";
import { readableOn } from "@/lib/color";
import { cn } from "@/lib/utils";
import type { TaskPriority, TaskType } from "@/lib/tasks";

/** Task-specific wrappers over the shared glyphs, kept so every screen speaks the same visual language. */

export function TypeIcon({ type, className }: { type: TaskType; className?: string }) {
  return <TypeGlyph type={type} className={className} />;
}

/** Priority as an icon and a word. Empty for "none" (an em dash when `showNone` is set). */
export function PriorityLabel({ priority, showNone = false }: { priority: TaskPriority; showNone?: boolean }) {
  if (priority === "NONE") return showNone ? <span className="text-text-subtle">—</span> : null;
  return <PriorityGlyph priority={priority} />;
}

/** A status as a coloured dot and its name. */
export function StatusBadge({ status }: { status: { name: string; color: string } }) {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 font-heading text-micro font-semibold uppercase tracking-wide" style={{ background: status.color, color: readableOn(status.color) }}>
      {status.name}
    </span>
  );
}

/** A label as a quiet chip with its colour as a dot. */
export function LabelChip({ label }: { label: { name: string; color: string } }) {
  return (
    <span className="inline-flex h-5 items-center gap-1.5 rounded-sm border border-border bg-surface-sunken px-2 text-xs text-muted-foreground">
      <span aria-hidden className="size-2 rounded-full" style={{ background: label.color }} />
      {label.name}
    </span>
  );
}

/** A person as initials in a small circle; the full name is the tooltip and the accessible name. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span title={name} role="img" aria-label={name} className={cn("inline-flex", className)}>
      <TileAvatar name={name} size={24} rounded="full" ring />
    </span>
  );
}

/** The team a task is assigned to, as a small pill. */
export function TeamChip({ team, className }: { team: { name: string }; className?: string }) {
  return (
    <span title={`Team: ${team.name}`} className={cn("inline-flex max-w-32 items-center gap-1 rounded-md bg-surface-sunken px-1.5 py-0.5 text-xs text-muted-foreground", className)}>
      <UsersRound className="size-3 shrink-0" aria-hidden /><span className="truncate">{team.name}</span>
    </span>
  );
}
