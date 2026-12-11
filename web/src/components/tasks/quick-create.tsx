"use client";

import { useMentionables } from "@/components/workspace/use-mentionables";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CalendarDays, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Alert, Select } from "@/components/ui/form";
import { Kbd } from "@/components/ui/kbd";
import { Switch } from "@/components/ui/switch";
import { RichEditor } from "@/components/rich-editor";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { PRIORITIES, TASK_TYPES, type TaskPriority, type TaskType } from "@/lib/tasks";
import { useQuery } from "@/lib/use-query";

const LAST_PROJECT = "sx_last_project";

/** Global "new task" dialog: press `c` anywhere in a workspace, type a title, hit Enter. */
export function QuickCreate({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Mounted only while open, so every opening starts with empty fields.
  return open ? <QuickCreateForm onClose={onClose} /> : null;
}

function QuickCreateForm({ onClose }: { onClose: () => void }) {
  const open = true;
  const { workspace, members } = useWorkspace();
  const mentionables = useMentionables();
  const router = useRouter();
  const params = useParams<{ projectId?: string }>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const title = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [chosenProject, setChosenProject] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState("");
  const [titleText, setTitleText] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TaskType>("TASK");
  const [priority, setPriority] = useState<TaskPriority>("NONE");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [createMore, setCreateMore] = useState(false);
  const [created, setCreated] = useState<string | null>(null);

  const projects = useQuery(["/api/v1/workspaces/{workspaceId}/projects", "components/tasks/quick-create:0", workspace.id, open], async () => (open ? api.GET("/api/v1/workspaces/{workspaceId}/projects", { params: { path: { workspaceId: workspace.id } } }) : { data: undefined }));

  const projectForTemplates = chosenProject ?? params.projectId ?? null;
  const templates = useQuery(["/api/v1/workspaces/{workspaceId}/projects/{projectId}/templates", "components/tasks/quick-create:1", workspace.id, open, projectForTemplates], async () => (open && projectForTemplates
      ? api.GET("/api/v1/workspaces/{workspaceId}/projects/{projectId}/templates", { params: { path: { workspaceId: workspace.id, projectId: projectForTemplates } } })
      : { data: [] as Schemas["TemplateDto"][] }));

  useEffect(() => {
    if (!open) return;
    title.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, onClose]);

  if (!open) return null;

  let remembered: string | null = null;
  try { remembered = localStorage.getItem(LAST_PROJECT); } catch { /* storage unavailable */ }
  const choices = projects.data ?? [];
  const defaultProject = choices.find((p) => p.id === params.projectId) ?? choices.find((p) => p.id === remembered) ?? choices[0];

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const projectId = String(new FormData(e.currentTarget).get("project"));
    setBusy(true);
    setError(null);
    const typed = titleText.trim();
    const { data, error } = templateId
      ? await api.POST("/api/v1/workspaces/{workspaceId}/projects/{projectId}/templates/{templateId}/create-task", {
        params: { path: { workspaceId: workspace.id, projectId, templateId } }, body: typed ? { title: typed } : {},
      })
      : await api.POST("/api/v1/workspaces/{workspaceId}/projects/{projectId}/tasks", {
        params: { path: { workspaceId: workspace.id, projectId } },
        body: {
          title: typed, type, priority,
          ...(description.trim() ? { description: description.trim() } : {}),
          ...(assigneeId ? { assigneeIds: [assigneeId] } : {}),
          ...(dueDate ? { dueDate: new Date(`${dueDate}T12:00:00`).toISOString() } : {}),
        },
      });
    setBusy(false);
    if (!data) return setError(errorMessage(error));
    try { localStorage.setItem(LAST_PROJECT, projectId); } catch { /* ignore */ }
    if (createMore) {
      // Stay open for the next one; keep project, type and priority since they usually repeat.
      setCreated(data.key); setTitleText(""); setDescription(""); setAssigneeId(""); setDueDate("");
      title.current?.focus();
      return;
    }
    onClose();
    router.push(`/w/${workspace.id}/tasks/${data.key}`);
  }

  const chip = "h-7";
  return (
    <Modal title="New task" onClose={onClose} large>
      <form ref={form} role="form" aria-label="Create task" onSubmit={submit} className="grid gap-4">
        {error && <Alert>{error}</Alert>}
        {created && !error && (
          <p role="status" className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-small text-success-text">
            <Check className="size-4" aria-hidden />Created <Link href={`/w/${workspace.id}/tasks/${created}`} onClick={onClose} className="font-mono font-medium underline">{created}</Link>. Add another below.
          </p>
        )}
        <div className="flex items-center gap-2 text-small text-muted-foreground">
          <span>in</span>
          <Select chip="neutral" id="qc-project" aria-label="Project" name="project" required defaultValue={defaultProject?.id} key={defaultProject?.id} onChange={(e) => { setChosenProject(e.target.value); setTemplateId(""); }}>
            {choices.filter((p) => !p.archived).map((p) => <option key={p.id} value={p.id}>{p.key} · {p.name}</option>)}
          </Select>
        </div>
        <label className="sr-only" htmlFor="qc-title">Title</label>
        <input id="qc-title" autoFocus ref={title} required={!templateId} maxLength={300} autoComplete="off" value={titleText} onChange={(e) => setTitleText(e.target.value)}
          placeholder={templateId ? "Leave empty to use the template title" : "What needs doing?"}
          className="h-11 w-full border-0 bg-transparent px-0 font-heading text-2xl font-semibold tracking-tight outline-none placeholder:font-normal placeholder:text-text-subtle" />
        {!templateId && (
          <div className="min-h-24">
            <RichEditor id="qc-description" value={description} onChange={setDescription} people={mentionables} rows={4} placeholder="Add a description. Type @ to mention someone, / for formatting." onSubmit={() => form.current?.requestSubmit()} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Task properties">
          <Select chip={assigneeId ? true : "neutral"} aria-label="Assignee" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
            <option value="">Assignee</option>
            {members.map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
          </Select>
          <Select chip={priority !== "NONE" ? true : "neutral"} aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>{PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.value === "NONE" ? "Priority" : p.label}</option>)}</Select>
          <Select chip="neutral" aria-label="Type" value={type} onChange={(e) => setType(e.target.value as TaskType)}>{TASK_TYPES.filter((t) => t.value !== "SUBTASK").map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</Select>
          <label className={cn(chip, "inline-flex items-center gap-1.5 rounded-md border px-2 text-small transition-colors focus-within:ring-[3px] focus-within:ring-focus/25", dueDate ? "border-primary/40 bg-selected text-primary-text" : "border-border-strong bg-surface text-muted-foreground hover:bg-surface-hover")}>
            <CalendarDays className="size-3.5" aria-hidden />
            <span className="sr-only">Due date</span>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Due date" className="bg-transparent text-small outline-none" />
          </label>
          {(templates.data?.length ?? 0) > 0 && (
            <Select chip={templateId ? true : "neutral"} id="qc-template" aria-label="Template" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
              <option value="">No template</option>
              {templates.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <label className="flex cursor-pointer items-center gap-2 text-small text-muted-foreground">
            <Switch checked={createMore} onCheckedChange={setCreateMore} aria-label="Create more" />Create more
          </label>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy || choices.length === 0}>{busy ? "Creating…" : "Create task"}<Kbd className="ml-1 border-primary-foreground/40 bg-transparent text-primary-foreground">Ctrl ↵</Kbd></Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
