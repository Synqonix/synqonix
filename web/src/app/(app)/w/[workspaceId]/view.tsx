"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleAlert, ListTodo, Trophy } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { PriorityLabel, StatusBadge, TypeIcon } from "@/components/tasks/badges";
import { Alert } from "@/components/ui/form";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { api } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { formatDate, isOverdue } from "@/lib/tasks";
import { useQuery } from "@/lib/use-query";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;

function greeting(now: Date) {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Stat({ label, value, icon: Icon, tone, href }: { label: string; value: number | string; icon: React.ComponentType<{ className?: string }>; tone?: "bad" | "good"; href?: string }) {
  const body = (
    <>
      <span className="flex items-center gap-2 text-small text-muted-foreground"><Icon className={cn("size-4", tone === "bad" && "text-danger", tone === "good" && "text-success")} aria-hidden />{label}</span>
      <span className={cn("font-heading text-3xl font-bold tracking-tight tabular-nums", tone === "bad" && value !== 0 && "text-danger-text")}>{value}</span>
    </>
  );
  const cls = "grid gap-1 rounded-xl border border-border bg-surface p-4";
  return href ? <Link href={href} className={cn(cls, "transition-colors hover:bg-surface-hover")} data-stat={label}>{body}</Link> : <div className={cls} data-stat={label}>{body}</div>;
}

function Panel({ title, href, hrefLabel = "View all", children }: { title: string; href?: string; hrefLabel?: string; children: React.ReactNode }) {
  return (
    <section className="grid content-start gap-3 rounded-xl border border-border bg-surface p-4" aria-label={title}>
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-base font-semibold tracking-tight">{title}</h2>
        {href && <Link href={href} className="inline-flex items-center gap-1 text-small text-muted-foreground hover:text-foreground">{hrefLabel}<ArrowRight className="size-3.5" aria-hidden /></Link>}
      </div>
      {children}
    </section>
  );
}

type Row = { id: string; key: string; title: string; type: Parameters<typeof TypeIcon>[0]["type"]; priority: Parameters<typeof PriorityLabel>[0]["priority"]; status: { name: string; color: string; category: string }; dueDate?: string | null };

function TaskRows({ items, ws, empty, showDue }: { items: Row[]; ws: string; empty: string; showDue?: boolean }) {
  if (items.length === 0) return <p className="py-6 text-center text-small text-muted-foreground">{empty}</p>;
  return (
    <ul className="-mx-2 grid">
      {items.map((t) => (
        <li key={t.id}>
          <Link href={`/w/${ws}/tasks/${t.key}`} className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-small transition-colors hover:bg-surface-hover">
            <TypeIcon type={t.type} />
            <span className="font-mono text-xs text-text-subtle">{t.key}</span>
            <span className={cn("min-w-0 flex-1 truncate font-medium", t.status.category === "DONE" && "font-normal text-text-subtle line-through")}>{t.title}</span>
            {showDue && t.dueDate && <span className={cn("whitespace-nowrap text-xs tabular-nums", isOverdue(t.dueDate, false) ? "font-medium text-danger-text" : "text-muted-foreground")}>{formatDate(t.dueDate)}</span>}
            <StatusBadge status={t.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Home: a summary of the person's own work, then the projects they can open. */
export default function HomePage() {
  const { workspace } = useWorkspace();
  const { user } = useAuth();
  const ws = workspace.id;
  const now = new Date();

  const overview = useQuery(["/api/v1/workspaces/{workspaceId}/insights/overview", "app/(app)/w/[workspaceId]/home:0", ws], () => api.GET("/api/v1/workspaces/{workspaceId}/insights/overview", { params: { path: { workspaceId: ws } } }));
  const mine = useQuery(["/api/v1/workspaces/{workspaceId}/tasks", "app/(app)/w/[workspaceId]/home:1", ws], () => api.GET("/api/v1/workspaces/{workspaceId}/tasks", { params: { path: { workspaceId: ws }, query: { assignee: "me", sort: "dueDate", order: "asc", limit: 50 } } }));
  const done = useQuery(["/api/v1/workspaces/{workspaceId}/tasks", "app/(app)/w/[workspaceId]/home:2", ws], () => api.GET("/api/v1/workspaces/{workspaceId}/tasks", { params: { path: { workspaceId: ws }, query: { assignee: "me", statusCategory: "DONE", sort: "updatedAt", order: "desc", limit: 6 } } }));
  const recent = useQuery(["/api/v1/workspaces/{workspaceId}/recent-tasks", "app/(app)/w/[workspaceId]/home:3", ws], () => api.GET("/api/v1/workspaces/{workspaceId}/recent-tasks", { params: { path: { workspaceId: ws } } }));

  const open = (mine.data?.items ?? []).filter((t) => t.status.category !== "DONE");
  // Tasks with a due date come first (the API sorts by due date), then the rest.
  const doNext = [...open.filter((t) => t.dueDate), ...open.filter((t) => !t.dueDate)].slice(0, 7);
  const overdue = open.filter((t) => isOverdue(t.dueDate, false)).length;
  const dueSoon = open.filter((t) => t.dueDate && !isOverdue(t.dueDate, false) && new Date(t.dueDate).getTime() - now.getTime() < 7 * DAY).length;
  const me = overview.data?.workload.find((r) => r.userId === user?.id);
  const first = (user?.name ?? "").split(" ")[0];
  const projects = overview.data?.projects ?? [];
  const workload = overview.data?.workload ?? [];
  const teamWorkload = overview.data?.teamWorkload ?? [];
  const error = overview.error ?? mine.error ?? done.error;

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">{greeting(now)}{first ? `, ${first}` : ""}</h1>
          <p className="text-small text-muted-foreground">{now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })} · {workspace.name}</p>
        </div>
      </header>

      {error && <Alert>{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open tasks" value={open.length} icon={ListTodo} href={`/w/${ws}/my-tasks`} />
        <Stat label="Overdue" value={overdue} icon={CircleAlert} tone="bad" href={`/w/${ws}/my-tasks`} />
        <Stat label="Due this week" value={dueSoon} icon={CheckCircle2} href={`/w/${ws}/my-tasks`} />
        <Stat label="Completed, 30 days" value={me?.doneLast30Days ?? 0} icon={Trophy} tone="good" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Do next" href={`/w/${ws}/my-tasks`}>
          <TaskRows items={doNext} ws={ws} showDue empty="Nothing assigned to you. Pick something from a project." />
        </Panel>
        <Panel title="Recently completed">
          <TaskRows items={done.data?.items ?? []} ws={ws} empty="Tasks you finish will show up here." />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Projects" href={`/w/${ws}/projects`} hrefLabel="All projects">
          {projects.length === 0 ? (
            <p className="py-6 text-center text-small text-muted-foreground">No projects yet. <Link href={`/w/${ws}/projects`} className="text-link underline">Create one</Link>.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {projects.map((p) => {
                const total = p.open + p.done;
                const pct = total ? Math.round((p.done / total) * 100) : 0;
                return (
                  <li key={p.projectId}>
                    <Link href={`/w/${ws}/projects/${p.projectId}`} className="grid gap-2 rounded-lg border border-border p-3 transition-colors hover:bg-surface-hover">
                      <span className="flex items-center justify-between gap-2"><span className="truncate font-medium">{p.name}</span><span className="font-mono text-xs text-text-subtle">{p.key}</span></span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-surface-sunken" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.name} progress`}><span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></span>
                      <span className="flex justify-between text-xs text-muted-foreground tabular-nums"><span>{p.open} open · {p.done} done</span><span className={p.overdue ? "text-danger-text" : undefined}>{p.overdue ? `${p.overdue} overdue` : `${pct}%`}</span></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <Panel title="Recently viewed">
          <TaskRows items={(recent.data?.items ?? []).slice(0, 6)} ws={ws} empty="Tasks you open will show up here." />
        </Panel>
      </div>

      {teamWorkload.length > 0 && (
        <Panel title="Team workload" href={`/w/${ws}/teams`} hrefLabel="Teams">
          <div className="overflow-x-auto">
            <table className="w-full text-small">
              <thead className="text-left text-xs text-muted-foreground">
                <tr><th className="pb-2 font-medium">Team</th><th className="pb-2 font-medium">Open</th><th className="pb-2 font-medium">Points</th><th className="pb-2 font-medium">Overdue</th><th className="pb-2 font-medium">Done, 30 days</th></tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {teamWorkload.map((r) => (
                  <tr key={r.teamId}>
                    <td className="py-2"><span className="flex items-center gap-2"><Avatar name={r.name} size={22} />{r.name}</span></td>
                    <td>{r.openTasks}</td><td>{r.openPoints}</td><td className={r.overdueTasks ? "font-medium text-danger-text" : undefined}>{r.overdueTasks}</td><td>{r.doneLast30Days}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {workload.length > 0 && (
        <Panel title="People workload">
          <div className="overflow-x-auto">
            <table className="w-full text-small">
              <thead className="text-left text-xs text-muted-foreground">
                <tr><th className="pb-2 font-medium">Person</th><th className="pb-2 font-medium">Open</th><th className="pb-2 font-medium">Points</th><th className="pb-2 font-medium">Overdue</th><th className="pb-2 font-medium">Done, 30 days</th></tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {workload.map((r) => (
                  <tr key={r.userId ?? "none"}>
                    <td className="py-2"><span className="flex items-center gap-2"><Avatar name={r.name} size={22} rounded="full" />{r.name}{r.userId === user?.id && <span className="text-xs text-text-subtle">(you)</span>}</span></td>
                    <td>{r.openTasks}</td><td>{r.openPoints}</td><td className={r.overdueTasks ? "font-medium text-danger-text" : undefined}>{r.overdueTasks}</td><td>{r.doneLast30Days}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
