"use client";

import { confirmDialog, onConfirm } from "@/components/ui/dialogs";
import { UsersRound, X } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AutomationCard } from "@/components/automation/automation-card";
import { ImportExport } from "@/components/project-tools/import-export";
import { RecurringTasks, Templates } from "@/components/project-tools/templates-recurring";
import { ProjectGithub } from "@/components/github/project-github";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { Button } from "@/components/ui/button";
import { Alert, Badge, Card, Field, Input, Select, Textarea } from "@/components/ui/form";
import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { useQuery } from "@/lib/use-query";
import { useProject } from "@/components/workspace/project-context";

type Project = Schemas["ProjectDetailDto"];

function useIds() {
  const { workspaceId, projectId } = useParams<{ workspaceId: string; projectId: string }>();
  return { workspaceId, projectId, path: { workspaceId, projectId } };
}

function Statuses({ project, reload }: { project: Project; reload: () => void }) {
  const { path } = useIds();
  const [error, setError] = useState<string | null>(null);
  // A status that still has tasks: ask where they should go.
  const [relocating, setRelocating] = useState<{ id: string; message: string } | null>(null);

  async function remove(statusId: string, moveTo?: string) {
    const { error, response } = await api.DELETE("/api/v1/workspaces/{workspaceId}/projects/{projectId}/statuses/{statusId}", {
      params: { path: { ...path, statusId }, query: moveTo ? { moveTo } : {} },
    });
    if (response.status === 409) return setRelocating({ id: statusId, message: errorMessage(error) });
    setError(error ? errorMessage(error) : null);
    setRelocating(null);
    reload();
  }

  async function run(p: Promise<{ error?: unknown }>) {
    const { error } = await p;
    setError(error ? errorMessage(error) : null);
    reload();
  }

  async function move(index: number, dir: -1 | 1) {
    const ids = project.statuses.map((s) => s.id);
    const target = index + dir;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    await run(api.PUT("/api/v1/workspaces/{workspaceId}/projects/{projectId}/statuses/order", { params: { path }, body: { ids } }));
  }

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    await run(api.POST("/api/v1/workspaces/{workspaceId}/projects/{projectId}/statuses", {
      params: { path },
      body: { name: String(f.get("name")), category: f.get("category") as Schemas["CreateStatusDto"]["category"] },
    }));
    form.reset();
  }

  return (
    <Card>
      <h2 className="mb-1 font-medium">Workflow</h2>
      <p className="mb-4 text-sm text-muted-foreground">Statuses become the columns of your board.</p>
      {error && <Alert>{error}</Alert>}
      <ol className="divide-y divide-border">
        {project.statuses.map((s, i) => (
          <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
              {s.name}
              <Badge>{s.category.replace("_", " ").toLowerCase()}</Badge>
              {!project.canManage && s.wipLimit !== null && <Badge>WIP {s.wipLimit}</Badge>}
            </span>
            {project.canManage && (
              <span className="flex items-center gap-1">
                <Input
                  type="number" min={1} max={999} placeholder="WIP" aria-label={`WIP limit for ${s.name}`} title="Kanban work-in-progress limit"
                  className="h-8 w-20" defaultValue={s.wipLimit ?? ""} key={`${s.id}-${s.wipLimit}`}
                  onBlur={(e) => {
                    const v = e.target.value === "" ? null : Number(e.target.value);
                    if (v !== (s.wipLimit ?? null)) void run(api.PATCH("/api/v1/workspaces/{workspaceId}/projects/{projectId}/statuses/{statusId}", { params: { path: { ...path, statusId: s.id } }, body: { wipLimit: v } }));
                  }}
                />
                <Button size="sm" variant="ghost" aria-label={`Move ${s.name} up`} disabled={i === 0} onClick={() => void move(i, -1)}>↑</Button>
                <Button size="sm" variant="ghost" aria-label={`Move ${s.name} down`} disabled={i === project.statuses.length - 1} onClick={() => void move(i, 1)}>↓</Button>
                <Button size="sm" variant="ghost" aria-label={`Delete ${s.name}`} onClick={() => void remove(s.id)}><X className="size-4" aria-hidden /></Button>
              </span>
            )}
          </li>
        ))}
      </ol>
      {relocating && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-border p-3 text-sm">
          <span>{relocating.message}.</span>
          <Select aria-label="Move tasks to" defaultValue="" onChange={(e) => e.target.value && void remove(relocating.id, e.target.value)}>
            <option value="" disabled>Move tasks to…</option>
            {project.statuses.filter((x) => x.id !== relocating.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
          <Button size="sm" variant="ghost" onClick={() => setRelocating(null)}>Cancel</Button>
        </div>
      )}
      {project.canManage && (
        <form onSubmit={add} className="mt-4 flex gap-2">
          <Input name="name" placeholder="New status" required maxLength={40} aria-label="Status name" />
          <Select name="category" aria-label="Category" defaultValue="IN_PROGRESS">
            <option value="TODO">To do</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="DONE">Done</option>
          </Select>
          <Button type="submit">Add</Button>
        </form>
      )}
    </Card>
  );
}

function CustomFields({ project }: { project: Project }) {
  const { workspaceId, projectId, path } = useIds();
  const fields = useQuery(["/api/v1/workspaces/{workspaceId}/projects/{projectId}/custom-fields", "app/(app)/w/[workspaceId]/projects/[projectId]/settings/page:0", workspaceId, projectId], () => api.GET("/api/v1/workspaces/{workspaceId}/projects/{projectId}/custom-fields", { params: { path } }));
  const [type, setType] = useState<Schemas["CreateCustomFieldDto"]["type"]>("TEXT");
  const [error, setError] = useState<string | null>(null);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const options = String(f.get("options") ?? "").split(",").map((o) => o.trim()).filter(Boolean);
    const { error } = await api.POST("/api/v1/workspaces/{workspaceId}/projects/{projectId}/custom-fields", {
      params: { path }, body: { name: String(f.get("name")), type, ...(type === "SELECT" ? { options } : {}) },
    });
    setError(error ? errorMessage(error) : null);
    if (!error) form.reset();
    fields.reload();
  }

  return (
    <Card>
      <h2 className="mb-1 font-medium">Custom fields</h2>
      <p className="mb-4 text-sm text-muted-foreground">Extra properties shown on every task in this project.</p>
      {error && <Alert>{error}</Alert>}
      <ul className="divide-y divide-border">
        {fields.data?.map((f) => (
          <li key={f.id} className="flex items-center justify-between py-2 text-sm">
            <span>{f.name} <Badge>{f.type.toLowerCase()}</Badge>{f.options && <span className="ml-2 text-xs text-muted-foreground">{f.options.join(", ")}</span>}</span>
            {project.canManage && (
              <Button size="sm" variant="ghost" aria-label={`Delete field ${f.name}`}
                onClick={() => onConfirm(`Delete "${f.name}" and its values on every task?`, () => api.DELETE("/api/v1/workspaces/{workspaceId}/projects/{projectId}/custom-fields/{fieldId}", { params: { path: { ...path, fieldId: f.id } } }).then(fields.reload))}><X className="size-4" aria-hidden /></Button>
            )}
          </li>
        ))}
        {fields.data?.length === 0 && <li className="py-2 text-sm text-muted-foreground">No custom fields yet.</li>}
      </ul>
      {project.canManage && (
        <form onSubmit={add} className="mt-4 flex flex-wrap gap-2">
          <Input name="name" placeholder="Field name" required maxLength={60} aria-label="Field name" className="w-48" />
          <Select aria-label="Field type" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            <option value="TEXT">Text</option>
            <option value="NUMBER">Number</option>
            <option value="DATE">Date</option>
            <option value="SELECT">Select</option>
            <option value="CHECKBOX">Checkbox</option>
          </Select>
          {type === "SELECT" && <Input name="options" placeholder="Options, comma separated" required aria-label="Options" className="w-64" />}
          <Button type="submit">Add field</Button>
        </form>
      )}
    </Card>
  );
}

function Labels({ project, reload }: { project: Project; reload: () => void }) {
  const { path } = useIds();
  const [error, setError] = useState<string | null>(null);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { error } = await api.POST("/api/v1/workspaces/{workspaceId}/projects/{projectId}/labels", {
      params: { path }, body: { name: String(new FormData(form).get("name")) },
    });
    setError(error ? errorMessage(error) : null);
    form.reset();
    reload();
  }

  return (
    <Card>
      <h2 className="mb-4 font-medium">Labels</h2>
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        {project.labels.map((l) => (
          <Badge key={l.id} className="gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />
            {l.name}
            {project.canManage && (
              <button
                aria-label={`Delete label ${l.name}`} className="ml-1 text-muted-foreground hover:text-foreground"
                onClick={() => void api.DELETE("/api/v1/workspaces/{workspaceId}/projects/{projectId}/labels/{labelId}", { params: { path: { ...path, labelId: l.id } } }).then(reload)}
              >×</button>
            )}
          </Badge>
        ))}
        {project.labels.length === 0 && <span className="text-sm text-muted-foreground">No labels yet.</span>}
      </div>
      {project.canManage && (
        <form onSubmit={add} className="mt-4 flex max-w-sm gap-2">
          <Input name="name" placeholder="New label" required maxLength={40} aria-label="Label name" />
          <Button type="submit">Add</Button>
        </form>
      )}
    </Card>
  );
}

function TeamsAccess({ project }: { project: Project }) {
  const { workspaceId, projectId, path } = useIds();
  const given = useQuery(["/api/v1/workspaces/{workspaceId}/projects/{projectId}/teams", "app/(app)/w/[workspaceId]/projects/[projectId]/settings/page:teams", workspaceId, projectId], () => api.GET("/api/v1/workspaces/{workspaceId}/projects/{projectId}/teams", { params: { path } }));
  const all = useQuery(["/api/v1/workspaces/{workspaceId}/teams", "app/(app)/w/[workspaceId]/projects/[projectId]/settings/page:teams-all", workspaceId], () => api.GET("/api/v1/workspaces/{workspaceId}/teams", { params: { path: { workspaceId } } }));
  const [error, setError] = useState<string | null>(null);
  const taken = new Set(given.data?.map((t) => t.teamId));

  async function setTeam(teamId: string, role: Schemas["SetProjectTeamDto"]["role"]) {
    const { error } = await api.PUT("/api/v1/workspaces/{workspaceId}/projects/{projectId}/teams", { params: { path }, body: { teamId, role } });
    setError(error ? errorMessage(error) : null);
    given.reload();
  }

  const available = (all.data ?? []).filter((t) => !taken.has(t.id));
  // Nothing to show to people who cannot change it, unless a team already has access.
  if (!project.canManage && (given.data?.length ?? 0) === 0) return null;
  return (
    <Card>
      <h2 className="mb-1 font-medium">Teams with access</h2>
      <p className="mb-3 text-sm text-muted-foreground">Everyone in a team gets its role here, including people who join the team later. A role given to a person directly takes priority.</p>
      {error && <Alert>{error}</Alert>}
      {(given.data?.length ?? 0) === 0 ? <p className="text-sm text-muted-foreground">No team has been added.</p> : (
        <ul className="divide-y divide-border">
          {given.data?.map((t) => (
            <li key={t.teamId} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="flex items-center gap-2"><UsersRound className="size-4 text-text-subtle" aria-hidden />{t.name} <span className="text-muted-foreground">{t.memberCount} {t.memberCount === 1 ? "person" : "people"}</span></span>
              <span className="flex items-center gap-2">
                {project.canManage ? (
                  <Select aria-label={`Role of ${t.name}`} value={t.role} onChange={(e) => void setTeam(t.teamId, e.target.value as Schemas["SetProjectTeamDto"]["role"])}>
                    <option value="ADMIN">Admin</option>
                    <option value="MEMBER">Member</option>
                    <option value="VIEWER">Viewer</option>
                  </Select>
                ) : <Badge>{t.role.toLowerCase()}</Badge>}
                {project.canManage && (
                  <Button size="sm" variant="ghost" aria-label={`Remove ${t.name}`}
                    onClick={() => void api.DELETE("/api/v1/workspaces/{workspaceId}/projects/{projectId}/teams/{teamId}", { params: { path: { ...path, teamId: t.teamId } } }).then(given.reload)}
                  ><X className="size-4" aria-hidden /></Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {project.canManage && (
        available.length > 0 ? (
          <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void setTeam(String(f.get("teamId")), f.get("role") as Schemas["SetProjectTeamDto"]["role"]); e.currentTarget.reset(); }} className="mt-4 flex flex-wrap gap-2">
            <Select name="teamId" aria-label="Team" required defaultValue="">
              <option value="" disabled>Add a team…</option>
              {available.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
            <Select name="role" aria-label="Team role" defaultValue="MEMBER">
              <option value="ADMIN">Admin</option>
              <option value="MEMBER">Member</option>
              <option value="VIEWER">Viewer</option>
            </Select>
            <Button type="submit">Add</Button>
          </form>
        ) : (all.data?.length ?? 0) === 0 ? <p className="mt-3 text-sm text-muted-foreground">There are no teams yet. Create one on the Teams page.</p> : null
      )}
    </Card>
  );
}

function Members({ project }: { project: Project }) {
  const { workspaceId, projectId, path } = useIds();
  const members = useQuery(["/api/v1/workspaces/{workspaceId}/projects/{projectId}/members", "app/(app)/w/[workspaceId]/projects/[projectId]/settings/page:1", workspaceId, projectId], () => api.GET("/api/v1/workspaces/{workspaceId}/projects/{projectId}/members", { params: { path } }));
  const wsMembers = useQuery(["/api/v1/workspaces/{workspaceId}/members", "app/(app)/w/[workspaceId]/projects/[projectId]/settings/page:2", workspaceId], () => api.GET("/api/v1/workspaces/{workspaceId}/members", { params: { path: { workspaceId } } }));
  const [error, setError] = useState<string | null>(null);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await api.PUT("/api/v1/workspaces/{workspaceId}/projects/{projectId}/members", {
      params: { path }, body: { userId: String(f.get("userId")), role: f.get("role") as Schemas["SetProjectMemberDto"]["role"] },
    });
    setError(error ? errorMessage(error) : null);
    members.reload();
  }

  const taken = new Set(members.data?.map((m) => m.userId));
  return (
    <Card>
      <h2 className="mb-1 font-medium">Project members</h2>
      {project.visibility === "PRIVATE" && <p className="mb-3 text-sm text-muted-foreground">Only these people and workspace admins can see this project.</p>}
      {error && <Alert>{error}</Alert>}
      <ul className="divide-y divide-border">
        {members.data?.map((m) => (
          <li key={m.userId} className="flex items-center justify-between py-2 text-sm">
            <span>{m.name} <span className="text-muted-foreground">{m.email}</span></span>
            <span className="flex items-center gap-2">
              <Badge>{m.role.toLowerCase()}</Badge>
              {project.canManage && m.userId !== project.leadId && (
                <Button size="sm" variant="ghost" aria-label={`Remove ${m.name}`}
                  onClick={() => void api.DELETE("/api/v1/workspaces/{workspaceId}/projects/{projectId}/members/{userId}", { params: { path: { ...path, userId: m.userId } } }).then(members.reload)}
                ><X className="size-4" aria-hidden /></Button>
              )}
            </span>
          </li>
        ))}
      </ul>
      {project.canManage && (
        <form onSubmit={add} className="mt-4 flex flex-wrap gap-2">
          <Select name="userId" aria-label="Person" required defaultValue="">
            <option value="" disabled>Add a person…</option>
            {wsMembers.data?.filter((m) => !taken.has(m.userId)).map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
          </Select>
          <Select name="role" aria-label="Role" defaultValue="MEMBER">
            <option value="ADMIN">Admin</option>
            <option value="MEMBER">Member</option>
            <option value="VIEWER">Viewer</option>
          </Select>
          <Button type="submit">Add</Button>
        </form>
      )}
    </Card>
  );
}

function AgileSettings({ project, reload }: { project: Project; reload: () => void }) {
  const { path } = useIds();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await api.PATCH("/api/v1/workspaces/{workspaceId}/projects/{projectId}", {
      params: { path },
      body: {
        methodology: f.get("methodology") as Schemas["UpdateProjectDto"]["methodology"],
        estimationUnit: f.get("estimationUnit") as Schemas["UpdateProjectDto"]["estimationUnit"],
        sprintDurationDays: Number(f.get("sprintDurationDays")),
        definitionOfDone: String(f.get("definitionOfDone")).trim() || null,
      },
    });
    setMsg(error ? { ok: false, text: errorMessage(error) } : { ok: true, text: "Saved." });
    reload();
  }

  return (
    <Card>
      <h2 className="mb-1 font-medium">Agile</h2>
      <p className="mb-4 text-sm text-muted-foreground">How this project plans and measures work.</p>
      <form key={`${project.methodology}-${project.estimationUnit}-${project.sprintDurationDays}-${project.definitionOfDone}`} onSubmit={save} className="grid max-w-lg gap-4">
        {msg && <Alert variant={msg.ok ? "success" : "error"}>{msg.text}</Alert>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Methodology" htmlFor="a-method">
            <Select id="a-method" name="methodology" defaultValue={project.methodology} className="w-full">
              <option value="SCRUM">Scrum (sprints and backlog)</option>
              <option value="KANBAN">Kanban (continuous flow)</option>
            </Select>
          </Field>
          <Field label="Estimates" htmlFor="a-unit">
            <Select id="a-unit" name="estimationUnit" defaultValue={project.estimationUnit} className="w-full">
              <option value="POINTS">Story points</option>
              <option value="TSHIRT">T-shirt sizes</option>
              <option value="HOURS">Hours</option>
            </Select>
          </Field>
        </div>
        <Field label="Default sprint length (days)" htmlFor="a-days">
          <Input id="a-days" name="sprintDurationDays" type="number" min={1} max={60} defaultValue={project.sprintDurationDays} className="w-32" />
        </Field>
        <Field label="Definition of done" htmlFor="a-dod" hint="Shown on every task. Markdown checklist works well.">
          <Textarea id="a-dod" name="definitionOfDone" defaultValue={project.definitionOfDone ?? ""} maxLength={10000} rows={4} />
        </Field>
        <Button type="submit" className="w-fit">Save agile settings</Button>
      </form>
    </Card>
  );
}

function ProjectSettings({ project, reload }: { project: Project; reload: () => void }) {
  const { workspace, isAdmin } = useWorkspace();
  const { path } = useIds();
  const router = useRouter();
  const wsMembers = useQuery(["/api/v1/workspaces/{workspaceId}/members", "app/(app)/w/[workspaceId]/projects/[projectId]/settings/page:3", workspace.id], () => api.GET("/api/v1/workspaces/{workspaceId}/members", { params: { path: { workspaceId: workspace.id } } }));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await api.PATCH("/api/v1/workspaces/{workspaceId}/projects/{projectId}", {
      params: { path },
      body: {
        name: String(f.get("name")),
        description: String(f.get("description")),
        visibility: f.get("visibility") as Schemas["UpdateProjectDto"]["visibility"],
        leadId: String(f.get("leadId")) || null,
      },
    });
    setMsg(error ? { ok: false, text: errorMessage(error) } : { ok: true, text: "Saved." });
    reload();
  }

  async function setArchived(archived: boolean) {
    await api.POST(archived ? "/api/v1/workspaces/{workspaceId}/projects/{projectId}/archive" : "/api/v1/workspaces/{workspaceId}/projects/{projectId}/restore", { params: { path } });
    reload();
  }

  async function remove() {
    if (!(await confirmDialog(`Delete ${project.name} and everything in it? This cannot be undone.`))) return;
    await api.DELETE("/api/v1/workspaces/{workspaceId}/projects/{projectId}", { params: { path } });
    router.push(`/w/${workspace.id}`);
  }

  return (
    <Card>
      <h2 className="mb-4 font-medium">Settings</h2>
      {/* remount once members load so the lead <select> picks up its default */}
      <form key={`${project.id}-${project.name}-${wsMembers.data ? "loaded" : "loading"}`} onSubmit={save} className="grid max-w-lg gap-4">
        {msg && <Alert variant={msg.ok ? "success" : "error"}>{msg.text}</Alert>}
        <Field label="Name" htmlFor="p-name"><Input id="p-name" name="name" defaultValue={project.name} required maxLength={80} /></Field>
        <Field label="Description" htmlFor="p-desc"><Textarea id="p-desc" name="description" defaultValue={project.description ?? ""} maxLength={2000} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Visibility" htmlFor="p-vis">
            <Select id="p-vis" name="visibility" defaultValue={project.visibility}>
              <option value="WORKSPACE">Everyone in workspace</option>
              <option value="PRIVATE">Private</option>
            </Select>
          </Field>
          <Field label="Lead" htmlFor="p-lead">
            <Select id="p-lead" name="leadId" defaultValue={project.leadId ?? ""}>
              <option value="">No lead</option>
              {wsMembers.data?.map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
            </Select>
          </Field>
        </div>
        <Button type="submit" className="w-fit">Save changes</Button>
      </form>
      <div className="mt-6 flex gap-3 border-t border-border pt-4">
        <Button variant="outline" onClick={() => void setArchived(!project.archived)}>{project.archived ? "Restore project" : "Archive project"}</Button>
        {isAdmin && <Button variant="outline" onClick={() => void remove()}>Delete project</Button>}
      </div>
    </Card>
  );
}

export default function ProjectSettingsPage() {
  const { project, reload } = useProject();
  return (
    <div className="grid gap-6">
      <Statuses project={project} reload={reload} />
      <CustomFields project={project} />
      <Labels project={project} reload={reload} />
      <Members project={project} />
      <TeamsAccess project={project} />
      <ProjectGithub project={project} />
      <AutomationCard project={project} />
      <Templates project={project} />
      <RecurringTasks project={project} />
      <ImportExport project={project} onImported={reload} />
      {project.canManage && <AgileSettings project={project} reload={reload} />}
      {project.canManage ? <ProjectSettings project={project} reload={reload} /> : <p className="text-sm text-muted-foreground">Only project admins can change these settings.</p>}
    </div>
  );
}
