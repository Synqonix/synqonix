"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Alert, Badge } from "@/components/ui/form";
import { ProjectProvider } from "@/components/workspace/project-context";
import { api } from "@/lib/api/client";
import { useQuery } from "@/lib/use-query";

export default function ProjectLayout({ children }: { children: React.ReactNode }) {
  const { workspaceId, projectId } = useParams<{ workspaceId: string; projectId: string }>();
  const project = useQuery(["/api/v1/workspaces/{workspaceId}/projects/{projectId}", "app/(app)/w/[workspaceId]/projects/[projectId]/layout:0", workspaceId, projectId], () => api.GET("/api/v1/workspaces/{workspaceId}/projects/{projectId}", { params: { path: { workspaceId, projectId } } }));

  if (project.loading) return <p className="text-sm text-muted-foreground">Loading project…</p>;
  if (!project.data) return <Alert>{project.error ?? "Project not found"}</Alert>;
  const p = project.data;

  return (
    <ProjectProvider project={p} reload={project.reload}>
      <div className="synqonix-project-page grid gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link href={`/w/${workspaceId}/projects`} className="hover:text-foreground">Projects</Link> <span aria-hidden>/</span> <span>{p.name}</span>
          </nav>
          <div className="mt-2 flex items-center gap-3">
            <Avatar name={p.name} size={36} />
            <h1 className="text-2xl font-semibold leading-8">{p.name}</h1>
            <Badge className="font-mono">{p.key}</Badge>
            {p.visibility === "PRIVATE" && <Badge>private</Badge>}
            {p.archived && <Badge>archived</Badge>}
          </div>
          {p.description && <p className="mt-1 text-small text-muted-foreground">{p.description}</p>}
        </div>
        {children}
      </div>
    </ProjectProvider>
  );
}
