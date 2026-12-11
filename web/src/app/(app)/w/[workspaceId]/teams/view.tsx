"use client";

import { Plus, UsersRound, X } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { onConfirm } from "@/components/ui/dialogs";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert, Select, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { useQuery } from "@/lib/use-query";

function TeamCard({ team, people, reload }: { team: Schemas["TeamDto"]; people: Schemas["MemberDto"][]; reload: () => void }) {
  const { workspace, isAdmin } = useWorkspace();
  const path = { workspaceId: workspace.id, teamId: team.id };
  const inTeam = new Set(team.members.map((m) => m.userId));
  const available = people.filter((p) => !inTeam.has(p.userId));

  async function add(userId: string) {
    if (!userId) return;
    await api.POST("/api/v1/workspaces/{workspaceId}/teams/{teamId}/members", { params: { path }, body: { userId } });
    reload();
  }

  return (
    <section aria-label={team.name} className="grid content-start gap-4 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-start gap-3">
        <Avatar name={team.name} size={40} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-heading text-base font-semibold tracking-tight">{team.name}</h2>
          <p className="text-small text-muted-foreground">{team.members.length} {team.members.length === 1 ? "member" : "members"}</p>
        </div>
        {isAdmin && (
          <Button size="sm" variant="ghost" onClick={() => onConfirm(`Delete team ${team.name}?`, () => api.DELETE("/api/v1/workspaces/{workspaceId}/teams/{teamId}", { params: { path } }).then(reload))}>
            Delete
          </Button>
        )}
      </div>
      {team.description && <p className="-mt-2 text-small text-muted-foreground">{team.description}</p>}
      {team.members.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border-strong px-3 py-4 text-center text-small text-muted-foreground">No one is in this team yet.</p>
      ) : (
        <ul className="-mx-2 grid">
          {team.members.map((m) => (
            <li key={m.userId} className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-surface-hover">
              <Avatar name={m.name} size={28} rounded="full" />
              <span className="min-w-0 flex-1 truncate text-small font-medium">{m.name}</span>
              {isAdmin && (
                <button aria-label={`Remove ${m.name} from ${team.name}`} className="rounded-md p-1 text-text-subtle opacity-0 transition-opacity hover:bg-surface-sunken hover:text-foreground focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-focus group-hover:opacity-100"
                  onClick={() => void api.DELETE("/api/v1/workspaces/{workspaceId}/teams/{teamId}/members/{userId}", { params: { path: { ...path, userId: m.userId } } }).then(reload)}>
                  <X className="size-3.5" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {isAdmin && available.length > 0 && (
        <Select chip="neutral" aria-label={`Add to ${team.name}`} value="" onChange={(e) => void add(e.target.value)}>
          <option value="" disabled>+ Add a person</option>
          {available.map((p) => <option key={p.userId} value={p.userId}>{p.name}</option>)}
        </Select>
      )}
    </section>
  );
}

function NewTeam({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { workspace } = useWorkspace();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await api.POST("/api/v1/workspaces/{workspaceId}/teams", { params: { path: { workspaceId: workspace.id } }, body: { name: String(f.get("name")).trim(), description: String(f.get("description") ?? "").trim() || undefined } });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    onCreated();
    onClose();
  }
  return (
    <Modal title="New team" onClose={onClose} wide description="Mention it with @, assign tasks to it, or give it access to a private project.">
      <form role="form" aria-label="Create team" onSubmit={create} className="grid gap-4">
        {error && <Alert>{error}</Alert>}
        <input name="name" autoFocus required maxLength={60} aria-label="Team name" placeholder="Backend" className="h-11 rounded-lg border border-border-strong bg-surface px-3 font-heading text-lg font-semibold tracking-tight outline-none placeholder:font-normal placeholder:text-text-subtle focus:border-focus focus:ring-[3px] focus:ring-focus/25" />
        <Textarea name="description" aria-label="Description" rows={2} maxLength={500} placeholder="What does this team own? (optional)" />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create team"}</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function TeamsPage() {
  const { workspace, isAdmin } = useWorkspace();
  const path = { workspaceId: workspace.id };
  const teams = useQuery(["/api/v1/workspaces/{workspaceId}/teams", "app/(app)/w/[workspaceId]/teams/page:0", workspace.id], () => api.GET("/api/v1/workspaces/{workspaceId}/teams", { params: { path } }));
  const people = useQuery(["/api/v1/workspaces/{workspaceId}/members", "app/(app)/w/[workspaceId]/teams/page:1", workspace.id], () => api.GET("/api/v1/workspaces/{workspaceId}/members", { params: { path } }));
  const [creating, setCreating] = useState(false);
  const newTeam = isAdmin && <Button onClick={() => setCreating(true)}><Plus aria-hidden /> New team</Button>;

  return (
    <div className="grid gap-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Teams</h1>
          <p className="text-small text-muted-foreground">Mention a team with @ to notify everyone in it, assign tasks to it, or give it access to a private project.</p>
        </div>
        {(teams.data?.length ?? 0) > 0 && newTeam}
      </div>
      {teams.error && <Alert>{teams.error}</Alert>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {teams.data?.map((t) => <TeamCard key={t.id} team={t} people={people.data ?? []} reload={teams.reload} />)}
      </div>
      {teams.data?.length === 0 && (
        <EmptyState icon={<UsersRound />} title="No teams yet" action={newTeam || undefined}>
          {isAdmin ? "Create a team, then add the people who work together. Mention it with @, assign tasks to it, or add it to a private project." : "An admin can create teams for the workspace."}
        </EmptyState>
      )}
      {creating && <NewTeam onClose={() => setCreating(false)} onCreated={teams.reload} />}
    </div>
  );
}
