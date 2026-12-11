"use client";

import { useMemo } from "react";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { api } from "@/lib/api/client";
import { useQuery } from "@/lib/use-query";

/** Something `@` can point at: a person, or a team (then `userId` holds the team id). */
export interface Mentionable { userId: string; name: string; team?: boolean }

/** People and teams of the workspace for the `@` picker. Teams without members are left out, since mentioning them reaches nobody. */
export function useMentionables(): Mentionable[] {
  const { workspace, members } = useWorkspace();
  const teams = useQuery(["/api/v1/workspaces/{workspaceId}/teams", "components/workspace/use-mentionables:0", workspace.id], () => api.GET("/api/v1/workspaces/{workspaceId}/teams", { params: { path: { workspaceId: workspace.id } } }));
  return useMemo(
    () => [...members, ...(teams.data ?? []).filter((t) => t.members.length > 0).map((t) => ({ userId: t.id, name: t.name, team: true }))],
    [members, teams.data],
  );
}
