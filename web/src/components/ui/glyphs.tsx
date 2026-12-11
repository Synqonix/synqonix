import { ArrowDown, ArrowUp, Bookmark, Bug, Flag, Minus, SquareCheck, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TaskPriority, TaskType } from "@/lib/tasks";

const TYPE_ICON = { TASK: SquareCheck, STORY: Bookmark, BUG: Bug, EPIC: Zap, SUBTASK: Minus } as const;
const TYPE_LABEL: Record<TaskType, string> = { TASK: "Task", STORY: "Story", BUG: "Bug", EPIC: "Epic", SUBTASK: "Sub-task" };

/** The task type as an outline icon. The type is also the accessible name. */
export function TypeGlyph({ type, className }: { type: TaskType; className?: string }) {
  const Icon = TYPE_ICON[type] ?? SquareCheck;
  return <Icon role="img" aria-label={TYPE_LABEL[type] ?? type} className={cn("size-4 shrink-0 text-muted-foreground", className)} />;
}

const PRIORITY_ICON = { URGENT: Flag, HIGH: ArrowUp, MEDIUM: Minus, LOW: ArrowDown, NONE: Minus } as const;
const PRIORITY_LABEL: Record<TaskPriority, string> = { URGENT: "Urgent", HIGH: "High", MEDIUM: "Medium", LOW: "Low", NONE: "No priority" };

/** Priority as an icon and a word; only Urgent is coloured. Renders nothing for "none" unless `showNone`. */
export function PriorityGlyph({ priority, showNone, iconOnly, className }: { priority: TaskPriority; showNone?: boolean; iconOnly?: boolean; className?: string }) {
  if (priority === "NONE" && !showNone) return null;
  const Icon = PRIORITY_ICON[priority] ?? Minus;
  return (
    <span className={cn("inline-flex items-center gap-1 text-small", priority === "URGENT" ? "text-danger-text" : "text-muted-foreground", className)}>
      <Icon aria-hidden className="size-4" />
      {iconOnly ? <span className="sr-only">{PRIORITY_LABEL[priority]}</span> : PRIORITY_LABEL[priority]}
    </span>
  );
}

/** A status as a coloured dot and its name. Pass the status colour from the project; the name carries the meaning. */
export function StatusDot({ name, color, className }: { name: string; color?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap text-small text-muted-foreground", className)}>
      <span aria-hidden className="size-2 rounded-full bg-control" style={color ? { background: color } : undefined} />
      {name}
    </span>
  );
}
