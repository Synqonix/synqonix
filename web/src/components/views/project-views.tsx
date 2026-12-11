"use client";

import { confirmDialog } from "@/components/ui/dialogs";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CalendarDays, GanttChart, KanbanSquare, ListTodo, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, Badge, Input, Select } from "@/components/ui/form";
import { MultiSelect } from "@/components/tasks/multi-select";
import { TaskList } from "@/components/tasks/task-list";
import { ActiveSprintBanner } from "@/components/agile/active-sprint-banner";
import { TaskPanel, useTaskPanel } from "@/components/tasks/task-panel";
import { BoardView } from "@/components/views/board";
import { CalendarView } from "@/components/views/calendar";
import { FilterBar } from "@/components/views/filter-bar";
import { TimelineView } from "@/components/views/timeline";
import { useProject } from "@/components/workspace/project-context";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { useQuery } from "@/lib/use-query";
import {
  CARD_FIELDS, LAYOUTS, LIST_COLUMNS, defaultViewState, fromView, layoutToApi, sameQuery, toViewQuery,
  type Layout, type Swimlane, type ViewState,
} from "@/lib/view-state";
import { cn } from "@/lib/utils";

type SavedView = Schemas["ViewDto"];

/** Layout switcher, saved views, filters and the chosen layout, for one project. Needs <Suspense>. */
const LAYOUT_ICON: Record<string, { icon: LucideIcon; tone: string }> = {
  list: { icon: ListTodo, tone: "text-text-subtle" },
  board: { icon: KanbanSquare, tone: "text-info" },
  calendar: { icon: CalendarDays, tone: "text-warning" },
  timeline: { icon: GanttChart, tone: "text-danger" },
};

function LayoutIcon({ value }: { value: string }) {
  const meta = LAYOUT_ICON[value];
  return meta ? <meta.icon aria-hidden className={cn("mr-1.5 size-4", meta.tone)} /> : null;
}

export function ProjectViews() {
  const { workspace } = useWorkspace();
  const { project } = useProject();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { openRef, open } = useTaskPanel();
  const ws = workspace.id;

  const layoutParam = params.get("layout");
  const layout: Layout = LAYOUTS.some((l) => l.value === layoutParam) ? (layoutParam as Layout) : "list";
  const viewParam = params.get("view");

  const [filters, setFilters] = useState<ViewState>(() => defaultViewState());
  const state: ViewState = { ...filters, layout };
  const [applied, setApplied] = useState<SavedView | null>(null);
  const [appliedFromUrl, setAppliedFromUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [version, setVersion] = useState(0);

  const views = useQuery(["/api/v1/workspaces/{workspaceId}/views", "components/views/project-views:0", ws, project.id, version], () => api.GET("/api/v1/workspaces/{workspaceId}/views", { params: { path: { workspaceId: ws }, query: { projectId: project.id } } }));

  const setUrl = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) { if (v === null) next.delete(k); else next.set(k, v); }
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const scrum = project.methodology === "SCRUM";
  const setLayout = (l: Layout) => {
    // A Scrum board shows the running sprint unless the user chose another scope.
    if (l === "board" && scrum && filters.filters.sprintId === "") setFilters({ ...filters, filters: { ...filters.filters, sprintId: "active" } });
    // ...and leaving the board drops that default again, so the list is not left empty when no sprint is running.
    else if (layout === "board" && l !== "board" && scrum && filters.filters.sprintId === "active") setFilters({ ...filters, filters: { ...filters.filters, sprintId: "" } });
    setUrl({ layout: l === "list" ? null : l });
  };
  const update = (next: ViewState) => { setFilters(next); if (next.layout !== layout) setLayout(next.layout); };

  const applyView = (v: SavedView | null) => {
    setApplied(v);
    setMessage(null);
    if (v) {
      const s = fromView(v);
      setFilters(s);
      setUrl({ view: v.id, layout: s.layout === "list" ? null : s.layout });
    } else {
      setFilters(defaultViewState());
      setUrl({ view: null, layout: null });
    }
  };

  // Open a view named in the URL (shared links) once it has loaded.
  const fromUrl = useQuery(["/api/v1/workspaces/{workspaceId}/views/{viewId}", "components/views/project-views:1", ws, viewParam, appliedFromUrl], async () => (viewParam && viewParam !== appliedFromUrl ? api.GET("/api/v1/workspaces/{workspaceId}/views/{viewId}", { params: { path: { workspaceId: ws, viewId: viewParam } } }) : { data: undefined }));
  if (fromUrl.data && viewParam === fromUrl.data.id && appliedFromUrl !== viewParam) {
    setAppliedFromUrl(viewParam);
    setApplied(fromUrl.data);
    setFilters(fromView(fromUrl.data));
  }

  const dirty = applied ? !sameQuery(state, fromView(applied)) : false;

  async function saveNew(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { data, error } = await api.POST("/api/v1/workspaces/{workspaceId}/views", {
      params: { path: { workspaceId: ws } },
      body: {
        name: String(f.get("name")), projectId: project.id, layout: layoutToApi(layout),
        scope: f.get("shared") ? "SHARED" : "PERSONAL", query: toViewQuery(state),
      },
    });
    if (!data) return setMessage({ ok: false, text: errorMessage(error) });
    setSaving(false);
    setApplied(data);
    setMessage({ ok: true, text: `Saved “${data.name}”.` });
    setUrl({ view: data.id });
    setVersion((v) => v + 1);
  }

  async function updateApplied() {
    if (!applied) return;
    const { data, error } = await api.PATCH("/api/v1/workspaces/{workspaceId}/views/{viewId}", {
      params: { path: { workspaceId: ws, viewId: applied.id } }, body: { layout: layoutToApi(layout), query: toViewQuery(state) },
    });
    if (!data) return setMessage({ ok: false, text: errorMessage(error) });
    setApplied(data);
    setMessage({ ok: true, text: "View updated." });
    setVersion((v) => v + 1);
  }

  async function deleteApplied() {
    if (!applied || !(await confirmDialog(`Delete the view “${applied.name}”?`))) return;
    const { error } = await api.DELETE("/api/v1/workspaces/{workspaceId}/views/{viewId}", { params: { path: { workspaceId: ws, viewId: applied.id } } });
    if (error) return setMessage({ ok: false, text: errorMessage(error) });
    applyView(null);
    setVersion((v) => v + 1);
  }

  const statuses = project.statuses;
  const visibleStatusIds = statuses.filter((s) => !state.hiddenStatusIds.includes(s.id)).map((s) => s.id);
  const visibleColumns = LIST_COLUMNS.filter((c) => !state.hiddenColumns.includes(c.id)).map((c) => c.id);
  const common = { state, activeKey: openRef, onOpen: (key: string) => open(key) };

  return (
    <div className="synqonix-project-views grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Layout" className="synqonix-layout-tabs inline-flex gap-0.5 rounded-lg border border-border bg-surface-sunken p-0.5">
          {LAYOUTS.map((l) => (
            <button
              key={l.value} role="tab" aria-selected={layout === l.value}
              onClick={() => setLayout(l.value)}
              className={cn("inline-flex h-7 items-center rounded-md px-3 text-small font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus", layout === l.value ? "bg-surface text-foreground shadow-card ring-1 ring-border-strong" : "text-muted-foreground hover:text-foreground")}
            >
              <LayoutIcon value={l.value} />
              {l.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select chip="neutral" aria-label="Saved views" value={applied?.id ?? ""} onChange={(e) => applyView(views.data?.find((v) => v.id === e.target.value) ?? null)}>
            <option value="">Default view</option>
            {views.data?.map((v) => <option key={v.id} value={v.id}>{v.scope === "SHARED" ? "Shared · " : ""}{v.name}</option>)}
          </Select>
          {applied && dirty && <Badge>modified</Badge>}
          {applied?.canEdit && dirty && <Button size="sm" variant="secondary" onClick={() => void updateApplied()}>Update view</Button>}
          {applied?.canEdit && <Button size="sm" variant="ghost" onClick={() => void deleteApplied()}>Delete view</Button>}
          <Button size="sm" variant="outline" onClick={() => setSaving((v) => !v)}>Save view…</Button>
        </div>
      </div>

      {saving && (
        <form onSubmit={saveNew} className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-3">
          <Input name="name" required maxLength={60} placeholder="View name" aria-label="View name" className="h-8 w-56" />
          <Checkbox name="shared" label="Share with the project" />
          <Button type="submit" size="sm">Save</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setSaving(false)}>Cancel</Button>
        </form>
      )}
      {message && <Alert variant={message.ok ? "success" : "error"}>{message.text}</Alert>}

      {scrum && layout === "board" && state.filters.sprintId === "active" && <ActiveSprintBanner />}

      <div className="synqonix-filter-bar">
      <FilterBar
        state={state} onChange={update} statuses={statuses} labels={project.labels}
        trailing={layout === "board" ? (
          <>
            <Select chip="neutral" aria-label="Swimlanes" value={state.swimlane} onChange={(e) => update({ ...state, swimlane: e.target.value as Swimlane })}>
              <option value="none">No swimlanes</option>
              <option value="assignee">Swimlanes: assignee</option>
              <option value="priority">Swimlanes: priority</option>
              <option value="epic">Swimlanes: epic</option>
              <option value="team">Swimlanes: team</option>
            </Select>
            <MultiSelect
              chip placeholder="Columns" aria-label="Visible columns"
              options={statuses.map((s) => ({ id: s.id, label: s.name }))} value={visibleStatusIds}
              onChange={(ids) => update({ ...state, hiddenStatusIds: statuses.map((s) => s.id).filter((id) => !ids.includes(id)) })}
            />
            <MultiSelect
              chip placeholder="Card fields" aria-label="Card fields"
              options={CARD_FIELDS.map((c) => ({ id: c.id, label: c.label }))} value={state.cardFields}
              onChange={(ids) => update({ ...state, cardFields: ids })}
            />
          </>
        ) : layout === "list" ? (
          <MultiSelect
            chip placeholder="Columns" aria-label="List columns"
            options={LIST_COLUMNS.map((c) => ({ id: c.id, label: c.label }))} value={visibleColumns}
            onChange={(ids) => update({ ...state, hiddenColumns: LIST_COLUMNS.map((c) => c.id).filter((id) => !ids.includes(id)) })}
          />
        ) : undefined}
      />
      </div>

      <div className="synqonix-view-canvas">
        {layout === "list" && <TaskList {...common} projectId={project.id} />}
        {layout === "board" && <BoardView {...common} projectId={project.id} />}
        {layout === "calendar" && <CalendarView {...common} projectId={project.id} />}
        {layout === "timeline" && <TimelineView {...common} projectId={project.id} />}
      </div>

      <TaskPanel taskRef={openRef} onClose={() => open(null)} onNavigate={(key) => open(key)} />
    </div>
  );
}
