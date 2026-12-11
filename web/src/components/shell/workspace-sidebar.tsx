"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarRange, CheckSquare, ChevronDown, Hash, Home, Layers, ListTodo, Lock, MessageSquare, Plus, Rocket, Route, Settings, Users, UsersRound, Zap } from "lucide-react";
import { useState } from "react";
import { useChat } from "@/components/chat/chat-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { focusRing } from "@/components/ui/styles";
import { TimerPill } from "@/components/time/time-tracking";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useQuery } from "@/lib/use-query";

const row = `flex h-8 items-center gap-2.5 rounded-md px-2 text-small transition-colors ${focusRing}`;
const idle = "text-muted-foreground hover:bg-surface-hover hover:text-foreground [&_svg]:text-text-subtle";
const on = "bg-selected font-medium text-primary-text [&_svg]:text-primary-text";

/** A count that sits at the end of a row: quiet by default, filled for mentions. */
function Count({ n, hot, label }: { n: number; hot?: boolean; label: string }) {
  return <span aria-label={label} className={cn("ml-auto min-w-5 rounded-sm border px-1 text-center font-mono text-micro font-medium leading-4.5", hot ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface-hover text-muted-foreground")}>{n > 99 ? "99+" : n}</span>;
}

/** A project with its pages underneath, opened automatically while you are inside it. */
function ProjectTree({ project: p, base, pathname }: { project: { id: string; name: string; visibility: string; methodology: string }; base: string; pathname: string }) {
  const root = `${base}/projects/${p.id}`;
  const inside = pathname === root || pathname.startsWith(`${root}/`);
  const [open, setOpen] = useState(inside);
  // Opening follows navigation (for instance from a link on Home), and stays under the person's control after that.
  const [seen, setSeen] = useState(inside);
  if (inside !== seen) { setSeen(inside); if (inside) setOpen(true); }
  const top = [
    { href: root, label: "Tasks", icon: ListTodo },
    ...(p.methodology === "SCRUM" ? [{ href: `${root}/backlog`, label: "Backlog", icon: Layers }] : []),
  ];
  const planning = [
    { href: `${root}/epics`, label: "Epics", icon: Zap },
    { href: `${root}/roadmap`, label: "Roadmap", icon: Route },
    { href: `${root}/releases`, label: "Releases", icon: Rocket },
  ];
  const bottom = [
    { href: `${root}/reports`, label: "Reports", icon: BarChart3 },
    { href: `${root}/settings`, label: "Settings", icon: Settings },
  ];
  const planningInside = planning.some((t) => pathname === t.href || pathname.startsWith(`${t.href}/`));
  const [planOpen, setPlanOpen] = useState(planningInside);
  const [planSeen, setPlanSeen] = useState(planningInside);
  if (planningInside !== planSeen) { setPlanSeen(planningInside); if (planningInside) setPlanOpen(true); }
  const link = (t: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }) => {
    const active = t.href === root ? pathname === root : pathname === t.href || pathname.startsWith(`${t.href}/`);
    return (
      <li key={t.href}>
        <Link href={t.href} aria-current={active ? "page" : undefined} className={cn(row, "h-7", active ? on : idle)}>
          <t.icon className="size-3.5 shrink-0" aria-hidden />{t.label}
        </Link>
      </li>
    );
  };
  const panel = `tree-${p.id}`;
  return (
    <div>
      <div className={cn(row, "pr-1", inside && !open ? on : idle)}>
        <Link href={root} className={cn("flex min-w-0 flex-1 items-center gap-2.5 rounded-sm", focusRing)}>
          <Avatar name={p.name} size={20} className="rounded-md" />
          <span className="flex-1 truncate">{p.name}</span>
          {p.visibility === "PRIVATE" && <Lock className="size-3 shrink-0 text-text-subtle" aria-label="private" />}
        </Link>
        <button type="button" aria-expanded={open} aria-controls={panel} aria-label={`${open ? "Collapse" : "Expand"} ${p.name}`} onClick={() => setOpen((v) => !v)} className={cn("rounded-sm p-1 text-text-subtle hover:bg-surface-hover hover:text-foreground", focusRing)}>
          <ChevronDown className={cn("size-3.5 transition-transform", !open && "-rotate-90")} aria-hidden />
        </button>
      </div>
      {open && (
        <ul id={panel} className="ml-[18px] mt-0.5 grid gap-0.5 border-l border-border pl-2">
          {top.map(link)}
          <li>
            <button type="button" aria-expanded={planOpen} aria-controls={`${panel}-planning`} onClick={() => setPlanOpen((v) => !v)} className={cn(row, "h-7 w-full", planningInside && !planOpen ? on : idle)}>
              <CalendarRange className="size-3.5 shrink-0" aria-hidden />
              <span className="flex-1 text-left">Planning</span>
              <ChevronDown className={cn("size-3.5 transition-transform", !planOpen && "-rotate-90")} aria-hidden />
            </button>
            {planOpen && <ul id={`${panel}-planning`} className="ml-[13px] mt-0.5 grid gap-0.5 border-l border-border pl-2">{planning.map(link)}</ul>}
          </li>
          {bottom.map(link)}
        </ul>
      )}
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-6">
      <div className="group flex items-center px-2">
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className={cn("flex flex-1 items-center gap-1 rounded-sm py-1 text-xs font-medium text-text-subtle transition-colors hover:text-foreground", focusRing)}>
          <ChevronDown className={cn("size-3 transition-transform", !open && "-rotate-90")} aria-hidden />
          {title}
        </button>
        {action}
      </div>
      {open && <div className="mt-1 grid gap-0.5">{children}</div>}
    </div>
  );
}

/** Slack/ClickUp-style navigation: workspace header, main sections, projects and channels. */
export function WorkspaceSidebar({ workspaceId, onNewTask, onNavigate }: { workspaceId: string; onNewTask(): void; onNavigate?(): void }) {
  const { workspace } = useWorkspace();
  const pathname = usePathname();
  const { channels, totalUnread } = useChat();
  const projects = useQuery(["/api/v1/workspaces/{workspaceId}/projects", "components/shell/workspace-sidebar:0", workspaceId], () => api.GET("/api/v1/workspaces/{workspaceId}/projects", { params: { path: { workspaceId }, query: { includeArchived: false } } }));

  const base = `/w/${workspaceId}`;
  const nav = [
    { href: base, label: "Home", icon: Home, exact: true },
    { href: `${base}/my-tasks`, label: "My tasks", icon: CheckSquare },
    { href: `${base}/chat`, label: "Chat", icon: MessageSquare, badge: totalUnread },
    { href: `${base}/members`, label: "Members", icon: Users },
    { href: `${base}/teams`, label: "Teams", icon: UsersRound },
    { href: `${base}/settings`, label: "Settings", icon: Settings },
  ];
  const isOn = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  const shownChannels = channels.filter((c) => c.isMember && !c.archived && c.type !== "DIRECT").slice(0, 8);

  return (
    <div className="synqonix-sidebar flex h-full flex-col" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) onNavigate?.(); }}>
      <div className="flex items-center gap-2.5 px-4 pb-3 pt-4">
        <Avatar name={workspace.name} size={32} />
        <div className="min-w-0">
          <p className="truncate font-heading text-sm font-medium leading-5">{workspace.name}</p>
          <p className="text-xs capitalize text-text-subtle">{workspace.role.toLowerCase()}</p>
        </div>
      </div>

      <div className="px-4 pb-1 pt-1">
          <Button className="synqonix-new-task w-full justify-start gap-2" onClick={() => { onNewTask(); onNavigate?.(); }}>
          <Plus aria-hidden /> New task <Kbd className="ml-auto border-primary-foreground/40 bg-transparent text-primary-foreground">C</Kbd>
        </Button>
      </div>

      <nav aria-label="Workspace" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-3">

        <div className="grid gap-0.5">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isOn(n.href, n.exact) ? "page" : undefined} className={cn(row, isOn(n.href, n.exact) ? on : idle)}>
              <n.icon className="size-4 shrink-0" aria-hidden />
              <span className="flex-1">{n.label}</span>
              {n.badge ? <Count n={n.badge} label={`${n.badge} unread messages`} /> : null}
            </Link>
          ))}
        </div>

        <Section title="Projects" action={<Link href={`${base}/projects?new=1`} aria-label="New project" title="New project" className={cn("rounded-sm p-1 text-text-subtle transition-colors hover:bg-surface-hover hover:text-foreground", focusRing)}><Plus className="size-3.5" aria-hidden /></Link>}>
          {projects.loading && <p className="px-2 py-1 text-xs text-text-subtle">Loading…</p>}
          {projects.data?.map((p) => <ProjectTree key={p.id} project={p} base={base} pathname={pathname} />)}
          {projects.data?.length === 0 && <p className="px-2 py-1 text-xs text-text-subtle">No projects yet</p>}
        </Section>

        {shownChannels.length > 0 && (
          <Section title="Channels">
            {shownChannels.map((c) => {
              const href = `${base}/chat?c=${c.id}`;
              return (
                <Link key={c.id} href={href} className={cn(row, idle, c.unreadCount > 0 && "font-medium text-foreground")}>
                  {c.type === "PRIVATE" ? <Lock className="size-4 shrink-0" aria-hidden /> : <Hash className="size-4 shrink-0" aria-hidden />}
                  <span className="flex-1 truncate">{c.name}</span>
                  {c.mentionCount > 0 ? <Count n={c.mentionCount} hot label={`${c.mentionCount} mentions`} /> : c.unreadCount > 0 ? <span className="size-2 rounded-full bg-primary" role="img" aria-label="unread" /> : null}
                </Link>
              );
            })}
          </Section>
        )}
      </nav>

      <div className="border-t border-border p-3"><TimerPill ws={workspaceId} /></div>
    </div>
  );
}
