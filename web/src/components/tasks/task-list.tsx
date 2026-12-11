"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown, MessageSquare, Plus } from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { Alert, Badge, Select } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Avatar, LabelChip, PriorityLabel, StatusBadge, TeamChip, TypeIcon } from "@/components/tasks/badges";
import { useProjectOptional } from "@/components/workspace/project-context";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { PRIORITIES, formatDate, isOverdue, type TaskPriority } from "@/lib/tasks";
import { filterParams, type ViewState } from "@/lib/view-state";
import { useProjectEvents } from "@/lib/use-project-events";
import { useQuery } from "@/lib/use-query";
import { cn } from "@/lib/utils";

const PAGE = 50;

/**
 * Task table driven by a `ViewState`: filters, sorting and column visibility come from the caller,
 * so the same list backs project views, "My tasks" and saved views.
 */
export function TaskList({ state, projectId, activeKey, onOpen, onLoaded }: {
  state: ViewState;
  projectId?: string;
  activeKey: string | null;
  onOpen: (key: string) => void;
  /** Called with the number of matching tasks, e.g. to show a count elsewhere. */
  onLoaded?: (total: number) => void;
}) {
  const { workspace, members } = useWorkspace();
  const project = useProjectOptional();
  const ws = workspace.id;
  // Cursors of the pages after the first, so "Previous" can step back (cursors only go forward).
  const [cursors, setCursors] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const quick = useRef<HTMLInputElement>(null);

  // Any filter change goes back to the first page.
  const filterKey = JSON.stringify([filterParams(state.filters), state.sort, state.order, projectId]);
  const [pageKey, setPageKey] = useState(filterKey);
  const [groupBy, setGroupBy] = useState<"status" | "team" | "none">("status");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  if (pageKey !== filterKey) {
    setPageKey(filterKey);
    setCursors([]);
  }
  const cursor = pageKey === filterKey ? cursors.at(-1) : undefined;

  const tasks = useQuery(["/api/v1/workspaces/{workspaceId}/tasks", "components/tasks/task-list:0", ws, filterKey, cursor], () => api.GET("/api/v1/workspaces/{workspaceId}/tasks", {
      params: {
        path: { workspaceId: ws },
        query: { ...filterParams(state.filters), projectId, sort: state.sort, order: state.order, limit: PAGE, cursor },
      },
    }).then((r) => { if (r.data) onLoaded?.(r.data.total); return r; }));
  useProjectEvents(projectId, () => tasks.reload());

  const hidden = new Set(state.hiddenColumns);
  const items = (tasks.data?.items ?? []).filter((t) => !state.filters.hideDone || t.status.category !== "DONE");
  const total = tasks.data?.total ?? 0;
  const statuses = project?.project.statuses ?? [];

  // `/` focuses the quick-add box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName) && quick.current) {
        e.preventDefault();
        quick.current.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  async function quickAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const title = String(new FormData(form).get("title")).trim();
    if (!title || !projectId) return;
    const { error } = await api.POST("/api/v1/workspaces/{workspaceId}/projects/{projectId}/tasks", { params: { path: { workspaceId: ws, projectId } }, body: { title } });
    if (error) return setError(errorMessage(error));
    setError(null);
    form.reset();
    tasks.reload();
  }

  async function bulk(changes: Schemas["BulkChangesDto"]) {
    const { error } = await api.PATCH("/api/v1/workspaces/{workspaceId}/tasks/bulk", { params: { path: { workspaceId: ws } }, body: { taskIds: [...selected], changes } });
    setError(error ? errorMessage(error) : null);
    if (!error) setSelected(new Set());
    tasks.reload();
  }

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOnPage = items.length > 0 && items.every((t) => selected.has(t.id));
  const cols = 2 + ["status", "priority", "assignees", "due"].filter((c) => !hidden.has(c)).length;

  type Group = { id: string; status: (typeof statuses)[number] | null; team: { name: string } | null | "none"; rows: typeof items };
  const teamIds = [...new Set(items.map((t) => t.team?.id).filter((id): id is string => !!id))];
  const groups: Group[] = groupBy === "status" && statuses.length > 0
    ? statuses.map((st) => ({ id: st.id, status: st, team: null, rows: items.filter((t) => t.status.id === st.id) })).filter((g) => g.rows.length > 0)
    : groupBy === "team"
    ? [
      ...teamIds.map((id) => ({ id, status: null, team: items.find((t) => t.team?.id === id)!.team!, rows: items.filter((t) => t.team?.id === id) })),
      ...(items.some((t) => !t.team) ? [{ id: "no-team", status: null, team: "none" as const, rows: items.filter((t) => !t.team) }] : []),
    ].sort((a, b) => Number(a.team === "none") - Number(b.team === "none"))
    : [{ id: "all", status: null, team: null, rows: items }];

  const renderRow = (t: (typeof items)[number]) => (
              <TR key={t.id} className={cn("cursor-pointer", activeKey === t.key && "bg-selected hover:bg-selected")} onClick={() => onOpen(t.key)}>
                <TD className="w-10 pr-0" onClick={(e) => e.stopPropagation()}><Checkbox aria-label={`Select ${t.key}`} checked={selected.has(t.id)} onChange={() => toggle(t.id)} /></TD>
                <TD className="max-w-md">
                  <div className="flex items-center gap-2.5">
                    <TypeIcon type={t.type} />
                    <span className="font-mono text-xs text-text-subtle">{t.key}</span>
                    <span className={cn("truncate font-medium", t.status.category === "DONE" && "font-normal text-text-subtle line-through")}>{t.title}</span>
                    {t.archived && <Badge>archived</Badge>}
                    {t.subtaskCount > 0 && <span className="font-mono text-xs text-text-subtle" title="Subtasks done">{t.subtaskDoneCount}/{t.subtaskCount}</span>}
                    {t.commentCount > 0 && <span className="inline-flex items-center gap-1 text-xs text-text-subtle" title="Comments"><MessageSquare className="size-3.5" aria-hidden /><span className="sr-only">Comments: </span>{t.commentCount}</span>}
                  </div>
                  {!hidden.has("labels") && t.labels.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1 pl-[26px]">{t.labels.map((l) => <LabelChip key={l.id} label={l} />)}</div>}
                </TD>
                {!hidden.has("status") && <TD><StatusBadge status={t.status} /></TD>}
                {!hidden.has("priority") && <TD><PriorityLabel priority={t.priority} /></TD>}
                {!hidden.has("assignees") && <TD><div className="flex items-center gap-2">{t.team && <TeamChip team={t.team} />}<span className="flex">{t.assignees.map((a, i) => <Avatar key={a.userId} name={a.name} className={i > 0 ? "-ml-1" : undefined} />)}</span></div></TD>}
                {!hidden.has("due") && <TD className={cn("whitespace-nowrap text-xs tabular-nums", isOverdue(t.dueDate, t.status.category === "DONE") ? "font-medium text-danger-text" : "text-muted-foreground")}>{formatDate(t.dueDate)}</TD>}
              </TR>
  );

  return (
    <div className="grid gap-3">
      {projectId && project?.project.archived !== true && (
        <form onSubmit={quickAdd} className="flex items-center gap-2 rounded-lg border border-dashed border-border-strong bg-surface px-3 transition-colors focus-within:border-focus focus-within:border-solid focus-within:ring-[3px] focus-within:ring-focus/25 hover:border-control">
          <Plus className="size-4 shrink-0 text-text-subtle" aria-hidden />
          <input ref={quick} name="title" placeholder="Add a task" aria-label="Quick add task" maxLength={300} autoComplete="off" className="h-9 min-w-0 flex-1 bg-transparent text-small outline-none placeholder:text-text-subtle" />
          <span className="flex items-center gap-1 text-xs text-text-subtle"><Kbd>/</Kbd> to focus <Kbd>Enter</Kbd> to add</span>
        </form>
      )}
      {error && <Alert>{error}</Alert>}

      <div className="flex items-center gap-2">
        <Select chip={groupBy === "none" ? "neutral" : true} aria-label="Group by" value={groupBy} onChange={(e) => setGroupBy(e.target.value as typeof groupBy)}>
          <option value="status">Group: Status</option>
          <option value="team">Group: Team</option>
          <option value="none">No grouping</option>
        </Select>
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-sunken px-3 py-2 text-sm" role="toolbar" aria-label="Bulk actions">
          <strong>{selected.size} selected</strong>
          {projectId && (
            <Select aria-label="Bulk status" value="" onChange={(e) => e.target.value && void bulk({ statusId: e.target.value })}>
              <option value="">Set status…</option>
              {statuses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          )}
          <Select aria-label="Bulk priority" value="" onChange={(e) => e.target.value && void bulk({ priority: e.target.value as TaskPriority })}>
            <option value="">Set priority…</option>
            {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
          <Select aria-label="Bulk assignee" value="" onChange={(e) => e.target.value && void bulk({ assigneeIds: e.target.value === "none" ? [] : [e.target.value] })}>
            <option value="">Assign to…</option>
            <option value="none">Unassigned</option>
            {members.map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
          </Select>
          <Button size="sm" variant="outline" onClick={() => void bulk({ archived: !state.filters.includeArchived })}>{state.filters.includeArchived ? "Restore" : "Archive"}</Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <Table>
          <THead>
            <tr>
              <TH className="w-10 pr-0"><Checkbox aria-label="Select all" checked={allOnPage} onChange={() => setSelected(allOnPage ? new Set() : new Set(items.map((t) => t.id)))} /></TH>
              <TH>Task</TH>
              {!hidden.has("status") && <TH>Status</TH>}
              {!hidden.has("priority") && <TH>Priority</TH>}
              {!hidden.has("assignees") && <TH>Assignees</TH>}
              {!hidden.has("due") && <TH>Due</TH>}
            </tr>
          </THead>
          <TBody>
            {groups.map((g) => (
              <Fragment key={g.id}>
                {(g.status || g.team) && (
                  <tr className="border-b border-border bg-surface-sunken/60">
                    <td colSpan={cols} className="px-3 py-1.5">
                      <button type="button" aria-expanded={!collapsed.has(g.id)} onClick={() => setCollapsed((c) => { const n = new Set(c); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n; })} className="flex items-center gap-2 rounded-md text-small hover:text-foreground">
                        <ChevronDown aria-hidden className={cn("size-4 text-text-subtle transition-transform", collapsed.has(g.id) && "-rotate-90")} />
                        {g.status ? <StatusBadge status={g.status} /> : g.team === "none" ? <span className="text-small text-muted-foreground">No team</span> : g.team ? <TeamChip team={g.team} className="max-w-48 text-small text-foreground" /> : null}
                        <span className="font-mono text-xs text-text-subtle">{g.rows.length}</span>
                      </button>
                    </td>
                  </tr>
                )}
                {!collapsed.has(g.id) && g.rows.map(renderRow)}
              </Fragment>
            ))}
            {!tasks.loading && items.length === 0 && (
              <tr><td colSpan={cols} className="px-4 py-10 text-center text-muted-foreground">No tasks match.</td></tr>
            )}
          </TBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{total} task{total === 1 ? "" : "s"}</span>
        <span className="flex items-center gap-2">
          <Button size="sm" variant="outline" disabled={cursor === undefined} onClick={() => setCursors((c) => c.slice(0, -1))}>Previous</Button>
          <Button size="sm" variant="outline" disabled={!tasks.data?.nextCursor} onClick={() => { const next = tasks.data?.nextCursor; if (next) setCursors((c) => [...c, next]); }}>Next</Button>
        </span>
      </div>
    </div>
  );
}
