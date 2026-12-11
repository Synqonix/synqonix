"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Archive, ChevronDown, Copy, FolderInput, LayoutTemplate, Link2, ListChecks, ListTree, Paperclip, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { onConfirm, promptDialog } from "@/components/ui/dialogs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Alert, Badge, Input, Select } from "@/components/ui/form";
import { MultiSelect } from "@/components/tasks/multi-select";
import { TimeTracking } from "@/components/time/time-tracking";
import { Development } from "@/components/github/development";
import { AcceptanceCriteria, Attachments, Checklists, Description, Discussions, Relations, Subtasks, type TaskDetail } from "@/components/tasks/task-sections";
import { Timeline } from "@/components/tasks/task-timeline";
import { LabelChip, TypeIcon } from "@/components/tasks/badges";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { POINT_SUGGESTIONS, TSHIRT_SIZES, UNIT_LABEL } from "@/lib/estimation";
import { useMilestones, useReleases, useSprints } from "@/lib/use-agile";
import { PRIORITIES, TASK_TYPES, formatDate, isOverdue, toDateInput, type TaskPriority, type TaskType } from "@/lib/tasks";
import { useQuery } from "@/lib/use-query";
import { cn } from "@/lib/utils";

type UpdateBody = Schemas["UpdateTaskDto"];

/** Jump links to the sections below, like ClickUp's "Add subtask / Create checklist / Attach file" list. */
function QuickActions({ epic }: { epic: boolean }) {
  const go = (id: string) => () => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    // Land on the first control in that section (its "add" row).
    window.setTimeout(() => el?.querySelector<HTMLElement>("input:not([type=file]), textarea, button:not([aria-expanded])")?.focus({ preventScroll: true }), 250);
  };
  const actions = [
    { label: epic ? "Add issue" : "Add sub-task", icon: ListTree, id: epic ? "section-issues-in-this-epic" : "section-sub-tasks" },
    { label: "Create checklist", icon: ListChecks, id: "section-checklists" },
    { label: "Link a task", icon: Link2, id: "section-linked-tasks" },
    { label: "Attach file", icon: Paperclip, id: "section-attachments" },
  ];
  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Quick actions" role="group">
      {actions.map((a) => (
        <button key={a.label} type="button" onClick={go(a.id)} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border px-2.5 text-small text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-focus">
          <a.icon className="size-3.5" aria-hidden />{a.label}
        </button>
      ))}
    </div>
  );
}

function Row({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={cn("grid min-h-9 grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-2", full && "xl:col-span-2")}>
      <span className="text-small text-muted-foreground">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * Full task view. Used both as a page and as the side panel on lists.
 * `onNavigate` is called when the task's key changes (moved to another project) or a related task is opened.
 */
export function TaskDetailView({
  taskRef, onClose, onChanged, onNavigate, panel = false,
}: {
  taskRef: string;
  onClose?: () => void;
  /** Fired after any edit so a surrounding list can refresh. */
  onChanged?: () => void;
  onNavigate?: (key: string) => void;
  panel?: boolean;
}) {
  const { workspace, members } = useWorkspace();
  const ws = workspace.id;
  const taskQuery = useQuery(["/api/v1/workspaces/{workspaceId}/tasks/{taskId}", "components/tasks/task-detail:0", ws, taskRef], () => api.GET("/api/v1/workspaces/{workspaceId}/tasks/{taskId}", { params: { path: { workspaceId: ws, taskId: taskRef } } }));
  const task = taskQuery.data;
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  // Title being edited; tied to the task it belongs to so navigating away discards it.
  const [titleDraft, setTitleDraft] = useState<{ ref: string; value: string } | null>(null);
  const title = titleDraft?.ref === taskRef ? titleDraft.value : null;
  const setTitle = (value: string | null) => setTitleDraft(value === null ? null : { ref: taskRef, value });

  const projectId = task?.projectId;
  const project = useQuery(["/api/v1/workspaces/{workspaceId}/projects/{projectId}", "components/tasks/task-detail:1", ws, projectId], async () => (projectId ? api.GET("/api/v1/workspaces/{workspaceId}/projects/{projectId}", { params: { path: { workspaceId: ws, projectId } } }) : { data: undefined }));
  const fields = useQuery(["/api/v1/workspaces/{workspaceId}/projects/{projectId}/custom-fields", "components/tasks/task-detail:2", ws, projectId], async () => (projectId ? api.GET("/api/v1/workspaces/{workspaceId}/projects/{projectId}/custom-fields", { params: { path: { workspaceId: ws, projectId } } }) : { data: undefined }));
  const teams = useQuery(["/api/v1/workspaces/{workspaceId}/teams", "components/tasks/task-detail:4", ws], () => api.GET("/api/v1/workspaces/{workspaceId}/teams", { params: { path: { workspaceId: ws } } }));
  const allProjects = useQuery(["/api/v1/workspaces/{workspaceId}/projects", "components/tasks/task-detail:3", ws, moving], async () => (moving ? api.GET("/api/v1/workspaces/{workspaceId}/projects", { params: { path: { workspaceId: ws } } }) : { data: undefined }));
  const needsEpic = task && (task.type === "STORY" || task.type === "TASK" || task.type === "BUG");
  const epics = useQuery(["/api/v1/workspaces/{workspaceId}/tasks", "components/tasks/task-detail:4", ws, projectId, needsEpic], async () => (needsEpic && projectId ? api.GET("/api/v1/workspaces/{workspaceId}/tasks", { params: { path: { workspaceId: ws }, query: { projectId, type: "EPIC", limit: 100 } } }) : { data: undefined }));

  // Remember the visit for "Recently viewed" (once per task).
  const taskId = task?.id;
  useEffect(() => {
    if (taskId) void api.POST("/api/v1/workspaces/{workspaceId}/tasks/{taskId}/viewed", { params: { path: { workspaceId: ws, taskId } } });
  }, [ws, taskId]);

  const scrum = project.data?.methodology === "SCRUM";
  const sprints = useSprints(ws, projectId, scrum);
  const releases = useReleases(ws, projectId);
  const milestones = useMilestones(ws, projectId);

  const reload = () => { taskQuery.reload(); setVersion((v) => v + 1); onChanged?.(); };

  if (taskQuery.loading) return <p className="p-4 text-sm text-muted-foreground">Loading task…</p>;
  if (!task) return <Alert>{taskQuery.error ?? "Task not found"}</Alert>;

  const path = { workspaceId: ws, taskId: task.id };
  const canManage = project.data?.canManage ?? false;
  const done = task.status.category === "DONE";

  async function update(body: UpdateBody) {
    const { error } = await api.PATCH("/api/v1/workspaces/{workspaceId}/tasks/{taskId}", { params: { path }, body });
    setError(error ? errorMessage(error) : null);
    reload();
  }

  async function act(call: Promise<{ error?: unknown; data?: unknown }>, then?: () => void) {
    const { error } = await call;
    if (error) return setError(errorMessage(error));
    setError(null);
    if (then) then();
    else reload();
  }

  async function moveTo(projectId: string) {
    const { data, error } = await api.POST("/api/v1/workspaces/{workspaceId}/tasks/{taskId}/move", { params: { path }, body: { projectId } });
    if (!data) return setError(errorMessage(error));
    setMoving(false);
    onChanged?.();
    onNavigate?.(data.key);
  }

  const statuses = project.data?.statuses ?? [];
  const labels = project.data?.labels ?? [];
  const sectionProps = { task, reload, ws };

  return (
    <div className={cn("grid gap-6", panel ? "p-5" : "")}>
      <header className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TypeIcon type={task.type} />
            <Link href={`/w/${ws}/tasks/${task.key}`} className="font-mono hover:underline">{task.key}</Link>
            {task.parent && <>
              <span>/</span>
              <button className="hover:underline" onClick={() => onNavigate?.(task.parent!.key)}>{task.parent.key}</button>
            </>}
            {task.archived && <Badge>archived</Badge>}
          </div>
          <div className="relative flex items-center gap-2">
            <Button size="sm" variant={task.isWatching ? "secondary" : "outline"} onClick={() => void act(task.isWatching
              ? api.DELETE("/api/v1/workspaces/{workspaceId}/tasks/{taskId}/watch", { params: { path } })
              : api.PUT("/api/v1/workspaces/{workspaceId}/tasks/{taskId}/watch", { params: { path } }))}>
              {task.isWatching ? "Watching" : "Watch"}
            </Button>
            {task.canEdit && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="sm" variant="secondary">Actions <ChevronDown aria-hidden /></Button></DropdownMenuTrigger>
                <DropdownMenuContent className="w-52">
                  <DropdownMenuItem icon={<LayoutTemplate />} onSelect={() => void promptDialog({ title: "Save as template", label: "Template name", defaultValue: task.title.slice(0, 80), confirmLabel: "Save template", maxLength: 80 }).then((name) => { if (name) void act(api.POST("/api/v1/workspaces/{workspaceId}/projects/{projectId}/templates/from-task/{taskRef}", { params: { path: { workspaceId: ws, projectId: task.projectId, taskRef: task.key } }, body: { name } })); })}>Save as template…</DropdownMenuItem>
                  <DropdownMenuItem icon={<Copy />} onSelect={() => void act(api.POST("/api/v1/workspaces/{workspaceId}/tasks/{taskId}/duplicate", { params: { path } }), () => { onChanged?.(); })}>Duplicate</DropdownMenuItem>
                  {task.type !== "SUBTASK" && <DropdownMenuItem icon={<FolderInput />} onSelect={() => setMoving(true)}>Move to project…</DropdownMenuItem>}
                  <DropdownMenuItem icon={<Archive />} onSelect={() => void act(api.POST(task.archived ? "/api/v1/workspaces/{workspaceId}/tasks/{taskId}/restore" : "/api/v1/workspaces/{workspaceId}/tasks/{taskId}/archive", { params: { path } }))}>{task.archived ? "Restore" : "Archive"}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem danger icon={<Trash2 />} onSelect={() => onConfirm(`Delete ${task.key}? This cannot be undone.`, () => act(api.DELETE("/api/v1/workspaces/{workspaceId}/tasks/{taskId}", { params: { path } }), () => { onChanged?.(); onClose?.(); }))}>Delete</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {onClose && <Button size="icon-sm" variant="ghost" aria-label="Close" onClick={onClose}><X aria-hidden /></Button>}
          </div>
        </div>
        {task.canEdit ? (
          <input
            aria-label="Task title"
            className={cn("w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 font-heading text-2xl text-foreground placeholder:text-text-subtle font-semibold leading-8 tracking-tight transition-colors hover:border-border focus-visible:border-focus focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-focus/25", done && "text-text-subtle")}
            value={title ?? task.title}
            maxLength={300}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => { if (title !== null && title.trim() && title.trim() !== task.title) void update({ title }); setTitle(null); }}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setTitle(null); e.currentTarget.blur(); } }}
          />
        ) : (
          <h1 className="text-2xl font-semibold leading-8">{task.title}</h1>
        )}
        {error && <Alert>{error}</Alert>}
        {moving && (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-surface p-3 text-sm">
            <span>Move {task.key} (and its sub-tasks) to</span>
            <Select aria-label="Destination project" defaultValue="" onChange={(e) => e.target.value && void moveTo(e.target.value)}>
              <option value="" disabled>Choose a project…</option>
              {allProjects.data?.filter((p) => p.id !== task.projectId && !p.archived).map((p) => <option key={p.id} value={p.id}>{p.key} — {p.name}</option>)}
            </Select>
            <Button size="sm" variant="ghost" onClick={() => setMoving(false)}>Cancel</Button>
          </div>
        )}
      </header>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="grid min-w-0 content-start gap-6">
        <aside className={cn("grid grid-cols-1 content-start gap-x-8 gap-y-0.5 pb-1 xl:grid-cols-2 [&_input:not([type=checkbox])]:h-8 [&_input:not([type=checkbox])]:border-transparent [&_input:not([type=checkbox])]:px-2 [&_input:not([type=checkbox])]:text-small [&_input:not([type=checkbox])]:hover:border-transparent [&_input:not([type=checkbox])]:hover:bg-surface-hover [&_input:not([type=checkbox])]:focus-visible:border-focus")}>
          <Row label="Status">
            <Select quiet aria-label="Status" value={task.status.id} disabled={!task.canEdit} onChange={(e) => void update({ statusId: e.target.value })} className="w-full">
              {statuses.map((s) => <option key={s.id} value={s.id} data-dot={s.color}>{s.name}</option>)}
            </Select>
          </Row>
          <Row label="Type">
            <Select quiet aria-label="Type" value={task.type} disabled={!task.canEdit} onChange={(e) => void update({ type: e.target.value as TaskType })} className="w-full">
              {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
          </Row>
          <Row label="Priority">
            <Select quiet aria-label="Priority" value={task.priority} disabled={!task.canEdit} onChange={(e) => void update({ priority: e.target.value as TaskPriority })} className="w-full">
              {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </Select>
          </Row>
          <Row full label="Assignees">
            <MultiSelect quiet
              placeholder="Unassigned" disabled={!task.canEdit}
              options={members.map((m) => ({ id: m.userId, label: m.name }))}
              value={task.assignees.map((a) => a.userId)}
              onChange={(ids) => void update({ assigneeIds: ids })}
            />
          </Row>
          <Row full label="Team">
            <Select quiet aria-label="Team" value={task.team?.id ?? ""} disabled={!task.canEdit} onChange={(e) => void update({ teamId: e.target.value || null })} className="w-full">
              <option value="">No team</option>
              {task.team && !teams.data?.some((t) => t.id === task.team?.id) && <option value={task.team.id}>{task.team.name}</option>}
              {teams.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Row>
          <Row full label="Labels">
            {task.canEdit ? (
              <MultiSelect quiet
                placeholder="No labels"
                options={labels.map((l) => ({ id: l.id, label: l.name }))}
                value={task.labels.map((l) => l.id)}
                onChange={(ids) => void update({ labelIds: ids })}
              />
            ) : (
              <div className="flex flex-wrap gap-1">{task.labels.map((l) => <LabelChip key={l.id} label={l} />)}</div>
            )}
          </Row>
          {needsEpic && (
            <Row full label="Epic">
              <Select quiet aria-label="Epic" value={task.parentId ?? ""} disabled={!task.canEdit} className="w-full"
                onChange={(e) => void update({ parentId: e.target.value || null })}>
                <option value="">None</option>
                {epics.data?.items.map((e) => <option key={e.id} value={e.id}>{e.key} — {e.title}</option>)}
              </Select>
            </Row>
          )}
          <Row label={UNIT_LABEL[project.data?.estimationUnit ?? "POINTS"]}>
            {project.data?.estimationUnit === "TSHIRT" ? (
              <Select quiet aria-label="Estimate" className="w-full" disabled={!task.canEdit} value={task.estimate ?? ""}
                onChange={(e) => void update({ estimate: e.target.value === "" ? null : Number(e.target.value) })}>
                <option value="">—</option>
                {TSHIRT_SIZES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                {task.estimate !== null && !TSHIRT_SIZES.some((t) => t.value === task.estimate) && <option value={task.estimate}>{task.estimate}</option>}
              </Select>
            ) : (
              <>
                <Input aria-label="Estimate" type="number" min={0} max={1000} step="0.5" list="estimate-suggestions" disabled={!task.canEdit} defaultValue={task.estimate ?? ""} key={`est-${task.estimate}`}
                  onBlur={(e) => { const v = e.target.value === "" ? null : Number(e.target.value); if (v !== task.estimate) void update({ estimate: v }); }} />
                {project.data?.estimationUnit !== "HOURS" && <datalist id="estimate-suggestions">{POINT_SUGGESTIONS.map((n) => <option key={n} value={n} />)}</datalist>}
              </>
            )}
          </Row>
          {scrum && task.type !== "EPIC" && (
            <Row full label="Sprint">
              <Select quiet aria-label="Sprint" className="w-full" disabled={!task.canEdit || task.sprint?.state === "COMPLETED"} value={task.sprint?.id ?? ""}
                onChange={(e) => void update({ sprintId: e.target.value || null })}>
                <option value="">Backlog</option>
                {sprints.data?.filter((sp) => sp.state !== "COMPLETED" || sp.id === task.sprint?.id).map((sp) => (
                  <option key={sp.id} value={sp.id}>{sp.name}{sp.state === "ACTIVE" ? " (active)" : sp.state === "COMPLETED" ? " (completed)" : ""}</option>
                ))}
              </Select>
            </Row>
          )}
          <Row label="Release">
            <Select quiet aria-label="Release" className="w-full" disabled={!task.canEdit} value={task.release?.id ?? ""} onChange={(e) => void update({ releaseId: e.target.value || null })}>
              <option value="">None</option>
              {releases.data?.filter((r) => r.status !== "ARCHIVED" || r.id === task.release?.id).map((r) => <option key={r.id} value={r.id}>{r.name}{r.status === "RELEASED" ? " (released)" : ""}</option>)}
            </Select>
          </Row>
          <Row label="Milestone">
            <Select quiet aria-label="Milestone" className="w-full" disabled={!task.canEdit} value={task.milestone?.id ?? ""} onChange={(e) => void update({ milestoneId: e.target.value || null })}>
              <option value="">None</option>
              {milestones.data?.map((x) => <option key={x.id} value={x.id}>{x.name}{x.closedAt ? " (closed)" : ""}</option>)}
            </Select>
          </Row>
          <Row label="Start date">
            <Input aria-label="Start date" type="date" disabled={!task.canEdit} defaultValue={toDateInput(task.startDate)} key={`start-${task.startDate}`}
              onChange={(e) => void update({ startDate: e.target.value ? e.target.value : null })} />
          </Row>
          <Row label="Due date">
            <div className="flex items-center gap-2">
              <Input aria-label="Due date" type="date" disabled={!task.canEdit} defaultValue={toDateInput(task.dueDate)} key={`due-${task.dueDate}`}
                onChange={(e) => void update({ dueDate: e.target.value ? e.target.value : null })} />
              {isOverdue(task.dueDate, done) && <Badge tone="danger">overdue</Badge>}
            </div>
          </Row>

          {(fields.data?.length ?? 0) > 0 && (
            <div className="mt-1 grid gap-x-8 gap-y-0.5 pt-1 xl:col-span-2 xl:grid-cols-2">
              {fields.data?.map((f) => (
                <CustomFieldRow key={f.id} field={f} value={(task.customFields.find((v) => v.fieldId === f.id)?.value ?? null) as string | number | boolean | null} disabled={!task.canEdit}
                  onChange={(value) => void update({ customFields: { [f.id]: value } })} />
              ))}
            </div>
          )}

          <div className="col-span-2 mt-1 grid gap-1 border-t border-border pt-3 text-xs text-muted-foreground">
            <span>Created {formatDate(task.createdAt)} by {members.find((m) => m.userId === task.reporterId)?.name ?? "someone"}</span>
            <span>Updated {formatDate(task.updatedAt)}</span>
            {task.completedAt && <span>Completed {formatDate(task.completedAt)}</span>}
            {task.watchers.length > 0 && <span>Watching: {task.watchers.map((w) => w.name).join(", ")}</span>}
          </div>
        </aside>
          <Description {...sectionProps} />
          {task.canEdit && <QuickActions epic={task.type === "EPIC"} />}
          <AcceptanceCriteria {...sectionProps} definitionOfDone={project.data?.definitionOfDone} />
          <Subtasks {...sectionProps} />
          <Checklists {...sectionProps} />
          <Relations {...sectionProps} />
          <Attachments {...sectionProps} />
          <TimeTracking taskId={task.id} taskKey={task.key} ws={ws} canEdit={task.canEdit} estimate={task.timeEstimateMinutes} onChanged={reload} />
          <Development taskId={task.id} ws={ws} canEdit={task.canEdit} version={version} />
        </div>

        {/* Comments and activity sit in their own pane, as in ClickUp. */}
        <div className="grid min-w-0 content-start gap-6 xl:border-l xl:border-border xl:pl-6">
          <Discussions task={task} ws={ws} />
          <Timeline task={task} ws={ws} canManage={canManage} version={version} />
        </div>

      </div>
    </div>
  );
}

function CustomFieldRow({
  field, value, disabled, onChange,
}: { field: Schemas["CustomFieldDto"]; value: string | number | boolean | null; disabled: boolean; onChange(v: string | number | boolean | null): void }) {
  const label = field.name;
  return (
    <Row label={label}>
      {field.type === "CHECKBOX" ? (
        <input type="checkbox" aria-label={label} checked={value === true} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      ) : field.type === "SELECT" ? (
        <Select aria-label={label} className="w-full" value={typeof value === "string" ? value : ""} disabled={disabled} onChange={(e) => onChange(e.target.value || null)}>
          <option value="">—</option>
          {field.options?.map((o) => <option key={o} value={o}>{o}</option>)}
        </Select>
      ) : field.type === "DATE" ? (
        <Input aria-label={label} type="date" disabled={disabled} defaultValue={typeof value === "string" ? value.slice(0, 10) : ""} key={String(value)} onChange={(e) => onChange(e.target.value || null)} />
      ) : field.type === "NUMBER" ? (
        <Input aria-label={label} type="number" disabled={disabled} defaultValue={typeof value === "number" ? value : ""} key={String(value)}
          onBlur={(e) => { const v = e.target.value === "" ? null : Number(e.target.value); if (v !== value) onChange(v); }} />
      ) : (
        <Input aria-label={label} disabled={disabled} maxLength={1000} defaultValue={typeof value === "string" ? value : ""} key={String(value)}
          onBlur={(e) => { const v = e.target.value || null; if (v !== value) onChange(v); }} />
      )}
    </Row>
  );
}

export type { TaskDetail };
