"use client";

import * as Popover from "@radix-ui/react-popover";
import { ListFilter, Search, X } from "lucide-react";
import { Select } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { floating } from "@/components/ui/styles";
import { cn } from "@/lib/utils";
import { useProjectOptional } from "@/components/workspace/project-context";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { useSprints } from "@/lib/use-agile";
import { PRIORITIES, TASK_TYPES } from "@/lib/tasks";
import type { ViewState } from "@/lib/view-state";

interface Props {
  state: ViewState;
  onChange(next: ViewState): void;
  statuses?: { id: string; name: string }[];
  labels?: { id: string; name: string }[];
  /** Hide the assignee filter (e.g. on "My tasks"). */
  hideAssignee?: boolean;
  /** Which sort options make sense for the current layout. */
  sorts?: { value: string; label: string }[];
  /** Extra controls on the right (columns, swimlanes, card fields). */
  trailing?: React.ReactNode;
}

export const LIST_SORTS = [
  { value: "position:asc", label: "Manual order" },
  { value: "createdAt:desc", label: "Newest first" },
  { value: "updatedAt:desc", label: "Recently updated" },
  { value: "priority:asc", label: "Priority" },
  { value: "dueDate:asc", label: "Due date" },
  { value: "startDate:asc", label: "Start date" },
  { value: "title:asc", label: "Title A–Z" },
];

/** Filters shared by every layout. Changes are applied immediately. */
export function FilterBar({ state, onChange, statuses, labels, hideAssignee, sorts, trailing }: Props) {
  const { workspace, members } = useWorkspace();
  const project = useProjectOptional()?.project;
  const scrum = project?.methodology === "SCRUM";
  const sprints = useSprints(workspace.id, project?.id, scrum);
  const set = (patch: Partial<ViewState["filters"]>) => onChange({ ...state, filters: { ...state.filters, ...patch } });
  const sortOptions = sorts ?? LIST_SORTS;

  const f = state.filters;
  const nameOf = (list: { id: string; name: string }[] | undefined, id: string) => list?.find((x) => x.id === id)?.name ?? "…";
  // One chip per active filter, so people see what narrows the list without opening the panel.
  const chips: { key: string; label: string; clear: Partial<ViewState["filters"]> }[] = [
    f.statusId && { key: "status", label: nameOf(statuses, f.statusId), clear: { statusId: "" } },
    f.type && { key: "type", label: TASK_TYPES.find((t) => t.value === f.type)?.label ?? f.type, clear: { type: "" as const } },
    f.priority && { key: "priority", label: PRIORITIES.find((p) => p.value === f.priority)?.label ?? f.priority, clear: { priority: "" as const } },
    f.assignee && { key: "assignee", label: f.assignee === "me" ? "Assigned to me" : f.assignee === "none" ? "Unassigned" : members.find((m) => m.userId === f.assignee)?.name ?? "Assignee", clear: { assignee: "" } },
    f.sprintId && { key: "sprint", label: f.sprintId === "active" ? "Active sprint" : f.sprintId === "none" ? "Backlog" : sprints.data?.find((sp) => sp.id === f.sprintId)?.name ?? "Sprint", clear: { sprintId: "" } },
    f.labelId && { key: "label", label: nameOf(labels, f.labelId), clear: { labelId: "" } },
    f.hideDone && { key: "hideDone", label: "Hide done", clear: { hideDone: false } },
    f.includeArchived && { key: "archived", label: "Archived", clear: { includeArchived: false } },
  ].filter(Boolean) as { key: string; label: string; clear: Partial<ViewState["filters"]> }[];
  const field = "grid gap-1 text-xs text-text-subtle";

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
      <label className="flex h-7 w-56 items-center gap-2 rounded-md border border-border-strong bg-surface px-2.5 transition-colors focus-within:border-focus focus-within:ring-[3px] focus-within:ring-focus/25 hover:border-control">
        <Search className="size-3.5 shrink-0 text-text-subtle" aria-hidden />
        <input aria-label="Search tasks" placeholder="Search by title or key" value={f.q} onChange={(e) => set({ q: e.target.value })} className="min-w-0 flex-1 bg-transparent text-small outline-none placeholder:text-text-subtle" />
      </label>
      <Popover.Root>
        <Popover.Trigger className={cn("inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-small transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-focus/25", chips.length ? "border-primary/40 bg-selected text-primary-text" : "border-border-strong bg-surface text-muted-foreground hover:bg-surface-hover hover:text-foreground")}>
          <ListFilter className="size-3.5" aria-hidden />Filter{chips.length > 0 && <span className="font-mono text-xs">{chips.length}</span>}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="start" sideOffset={6} aria-label="Filters" className={cn(floating, "z-50 grid w-72 gap-3 p-3")}>
            {statuses && state.layout === "list" && (
              <label className={field}>Status
                <Select aria-label="Filter by status" value={f.statusId} onChange={(e) => set({ statusId: e.target.value })}>
                  <option value="">All statuses</option>
                  {statuses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </label>
            )}
            <label className={field}>Type
              <Select aria-label="Filter by type" value={f.type} onChange={(e) => set({ type: e.target.value as ViewState["filters"]["type"] })}>
                <option value="">All types</option>
                {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
            </label>
            <label className={field}>Priority
              <Select aria-label="Filter by priority" value={f.priority} onChange={(e) => set({ priority: e.target.value as ViewState["filters"]["priority"] })}>
                <option value="">Any priority</option>
                {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </Select>
            </label>
            {!hideAssignee && (
              <label className={field}>Assignee
                <Select aria-label="Filter by assignee" value={f.assignee} onChange={(e) => set({ assignee: e.target.value })}>
                  <option value="">Anyone</option>
                  <option value="me">Assigned to me</option>
                  <option value="none">Unassigned</option>
                  {members.map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
                </Select>
              </label>
            )}
            {scrum && (
              <label className={field}>Sprint
                <Select aria-label="Filter by sprint" value={f.sprintId} onChange={(e) => set({ sprintId: e.target.value })}>
                  <option value="">All sprints</option>
                  <option value="active">Active sprint</option>
                  <option value="none">Backlog</option>
                  {sprints.data?.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}{sp.state === "COMPLETED" ? " (done)" : ""}</option>)}
                </Select>
              </label>
            )}
            {labels && labels.length > 0 && (
              <label className={field}>Label
                <Select aria-label="Filter by label" value={f.labelId} onChange={(e) => set({ labelId: e.target.value })}>
                  <option value="">Any label</option>
                  {labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </Select>
              </label>
            )}
            {state.layout === "list" && (
              <label className={field}>Sort by
                <Select aria-label="Sort by" value={`${state.sort}:${state.order}`} onChange={(e) => { const [sort, order] = e.target.value.split(":"); onChange({ ...state, sort: sort as ViewState["sort"], order: order as "asc" | "desc" }); }}>
                  {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              </label>
            )}
            <div className="grid gap-2 border-t border-border pt-3">
              <Checkbox label="Hide done" className="text-small text-muted-foreground" checked={f.hideDone} onChange={(e) => set({ hideDone: e.target.checked })} />
              <Checkbox label="Archived" className="text-small text-muted-foreground" checked={f.includeArchived} onChange={(e) => set({ includeArchived: e.target.checked })} />
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {chips.map((c) => (
        <span key={c.key} className="inline-flex h-7 items-center gap-1 rounded-md bg-selected pl-2.5 pr-1 text-small text-primary-text">
          {c.label}
          <button type="button" aria-label={`Remove filter ${c.label}`} onClick={() => set(c.clear)} className="rounded-sm p-0.5 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus"><X className="size-3" aria-hidden /></button>
        </span>
      ))}
      {chips.length > 1 && (
        <button type="button" onClick={() => set({ statusId: "", type: "", priority: "", assignee: "", sprintId: "", labelId: "", hideDone: false, includeArchived: false })} className="text-small text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">Clear all</button>
      )}
      {trailing && <div className="ml-auto flex flex-wrap items-center gap-2">{trailing}</div>}
    </div>
  );
}
