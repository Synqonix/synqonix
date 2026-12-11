"use client";

import { Bug, Columns3, Globe, Lock, Square, Timer } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type Template = NonNullable<Schemas["CreateProjectDto"]["template"]>;

const TEMPLATES: { value: Template; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: "SCRUM", label: "Scrum", hint: "Plan in sprints with a backlog and story points", icon: Timer },
  { value: "KANBAN", label: "Kanban", hint: "A continuous board with limits on work in progress", icon: Columns3 },
  { value: "BUG_TRACKING", label: "Bug tracking", hint: "Triage, fix and verify defects", icon: Bug },
  { value: "BLANK", label: "Blank", hint: "Just To Do, In Progress and Done", icon: Square },
];

/** "Synqonix Web" becomes SW, "Billing" becomes BILL. */
export function keyFromName(name: string): string {
  const words = name.trim().split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (words.length === 0) return "";
  const key = words.length > 1 ? words.map((w) => w[0]).join("").slice(0, 5) : words[0].slice(0, 4);
  return /^[A-Za-z]/.test(key) ? key.toUpperCase() : `P${key}`.toUpperCase();
}

const choice = "flex cursor-pointer gap-3 rounded-xl border border-border-strong bg-surface p-2.5 text-left transition-colors hover:bg-surface-hover has-checked:border-primary has-checked:bg-selected has-focus-visible:ring-[3px] has-focus-visible:ring-focus/25";

/** Create-project dialog: name first, a key that follows it, a template picked from cards, and who can see it. */
export function NewProjectDialog({ workspaceId, onClose }: { workspaceId: string; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [keyEdited, setKeyEdited] = useState(false);
  const [template, setTemplate] = useState<Template>("SCRUM");
  const [visibility, setVisibility] = useState<"WORKSPACE" | "PRIVATE">("WORKSPACE");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await api.POST("/api/v1/workspaces/{workspaceId}/projects", {
      params: { path: { workspaceId } },
      body: { name: name.trim(), key: key.toUpperCase(), description: description.trim() || undefined, template, visibility },
    });
    setBusy(false);
    if (!data) return setError(errorMessage(error));
    onClose();
    router.push(`/w/${workspaceId}/projects/${data.id}`);
  }

  return (
    <Modal title="New project" onClose={onClose} large>
      <form role="form" aria-label="Create project" onSubmit={submit} className="grid gap-4">
        {error && <Alert>{error}</Alert>}
        <div className="grid grid-cols-[minmax(0,1fr)_7rem] items-end gap-3">
          <label className="grid gap-1.5 text-small font-medium">Name
            <input autoFocus required maxLength={80} value={name} placeholder="Website redesign" onChange={(e) => { setName(e.target.value); if (!keyEdited) setKey(keyFromName(e.target.value)); }}
              className="h-11 w-full min-w-0 rounded-lg border border-border-strong bg-surface px-3 font-heading text-lg font-semibold tracking-tight outline-none transition-colors placeholder:font-normal placeholder:text-text-subtle focus:border-focus focus:ring-[3px] focus:ring-focus/25" />
          </label>
          <label className="grid gap-1.5 text-small font-medium">Key
            <input required pattern="[A-Za-z][A-Za-z0-9]{1,9}" maxLength={10} value={key} placeholder="WEB" aria-describedby="key-hint" onChange={(e) => { setKey(e.target.value.toUpperCase()); setKeyEdited(true); }}
              className="h-11 w-full min-w-0 rounded-lg border border-border-strong bg-surface px-3 font-mono text-small uppercase outline-none transition-colors placeholder:text-text-subtle focus:border-focus focus:ring-[3px] focus:ring-focus/25" />
          </label>
        </div>
        <p id="key-hint" className="-mt-3 text-xs text-text-subtle">Tasks are numbered with the key, like {key || "WEB"}-12.</p>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-small font-medium">How does your team work?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {TEMPLATES.map((t) => (
              <label key={t.value} className={choice}>
                <input type="radio" name="template" value={t.value} checked={template === t.value} onChange={() => setTemplate(t.value)} className="sr-only" />
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-sunken text-muted-foreground"><t.icon className="size-4" aria-hidden /></span>
                <span className="grid gap-0.5"><span className="text-small font-medium">{t.label}</span><span className="text-xs text-muted-foreground">{t.hint}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-small font-medium">Who can see it?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {([["WORKSPACE", "Everyone in the workspace", "Anyone in the workspace can find and open it", Globe], ["PRIVATE", "Only people you add", "Hidden from everyone else", Lock]] as const).map(([v, label, hint, Icon]) => (
              <label key={v} className={cn(choice, "items-center")}>
                <input type="radio" name="visibility" value={v} checked={visibility === v} onChange={() => setVisibility(v)} className="sr-only" />
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="grid gap-0.5"><span className="text-small font-medium">{label}</span><span className="text-xs text-muted-foreground">{hint}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="grid gap-1.5 text-small font-medium">Description <span className="sr-only">(optional)</span>
          <Textarea value={description} maxLength={2000} rows={1} placeholder="What is this project for? (optional)" onChange={(e) => setDescription(e.target.value)} />
        </label>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy || !name.trim() || !key}>{busy ? "Creating…" : "Create project"}</Button>
        </div>
      </form>
    </Modal>
  );
}
