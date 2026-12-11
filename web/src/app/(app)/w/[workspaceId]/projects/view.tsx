"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { NewProjectDialog } from "@/components/projects/new-project-dialog";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Alert, Badge, Card } from "@/components/ui/form";
import { api } from "@/lib/api/client";
import { canCreateProjects } from "@/lib/permissions";
import { useQuery } from "@/lib/use-query";

export default function ProjectsPage() {
  const { workspace } = useWorkspace();
  const params = useSearchParams();
  const [showArchived, setShowArchived] = useState(false);
  const [creating, setCreating] = useState(() => params.has("new"));

  const projects = useQuery(["/api/v1/workspaces/{workspaceId}/projects", "app/(app)/w/[workspaceId]/page:0", workspace.id, showArchived], () =>
      api.GET("/api/v1/workspaces/{workspaceId}/projects", {
        params: { path: { workspaceId: workspace.id }, query: { includeArchived: showArchived } },
      }));

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
            Show archived
          </label>
          {canCreateProjects(workspace.role) && (
            <Button onClick={() => setCreating(true)}>New project</Button>
          )}
        </div>
      </div>

      {creating && <NewProjectDialog workspaceId={workspace.id} onClose={() => setCreating(false)} />}

      {projects.error && <Alert>{projects.error}</Alert>}
      <div className="grid gap-3 sm:grid-cols-2">
        {projects.data?.map((p) => (
          <Link key={p.id} href={`/w/${workspace.id}/projects/${p.id}`}>
            <Card className="flex h-full gap-4 p-4 transition-colors hover:border-border-strong hover:bg-surface-hover">
              <Avatar name={p.name} size={44} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{p.name}</span>
                  <span className="flex gap-1">
                    {p.visibility === "PRIVATE" && <Badge>private</Badge>}
                    {p.archived && <Badge>archived</Badge>}
                    <Badge className="font-mono">{p.key}</Badge>
                  </span>
                </div>
                {p.description ? <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p> : <p className="mt-1 text-sm text-muted-foreground/70">No description</p>}
              </div>
            </Card>
          </Link>
        ))}
      </div>
      {projects.data?.length === 0 && <p className="text-sm text-muted-foreground">No projects yet.</p>}
    </div>
  );
}
