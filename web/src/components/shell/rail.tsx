"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Tooltip } from "@/components/ui/tooltip";
import { UserMenu } from "@/components/shell/user-menu";
import { focusRing } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

export interface RailWorkspace { id: string; name: string }

/** The narrow dark column of workspaces on the left, as in Slack. */
export function Rail({ workspaces, activeId }: { workspaces: RailWorkspace[]; activeId: string | null }) {
  return (
    <nav aria-label="Workspaces" className="synqonix-rail hidden w-14 shrink-0 flex-col items-center gap-3 rounded-lg bg-rail py-3 md:flex">
      <div className="flex min-h-0 flex-1 flex-col items-center gap-2 overflow-y-auto py-1">
        {workspaces.map((w) => {
          const active = w.id === activeId;
          return (
            <Tooltip key={w.id} content={w.name} side="right">
              <Link href={`/w/${w.id}`} aria-label={w.name} aria-current={active ? "page" : undefined} className={cn("rounded-lg p-0.5 transition-colors", focusRing, active ? "bg-rail-foreground/20" : "hover:bg-rail-foreground/10")}>
                <Avatar name={w.name} size={32} className="border-0 bg-rail-foreground/15 text-rail-foreground" />
              </Link>
            </Tooltip>
          );
        })}
        <Tooltip content="Add or browse workspaces" side="right">
          <Link href="/dashboard?all" aria-label="Add a workspace" className={cn("flex size-8 items-center justify-center rounded-lg border border-dashed border-rail-foreground/40 text-rail-foreground/70 transition-colors hover:border-rail-foreground hover:text-rail-foreground", focusRing)}>
            <Plus className="size-4" aria-hidden />
          </Link>
        </Tooltip>
      </div>
      <UserMenu placement="right" />
    </nav>
  );
}
