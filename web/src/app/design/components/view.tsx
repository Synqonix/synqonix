"use client";

import { useState } from "react";
import { Copy, GitBranch, Inbox, ListFilter, Moon, Pencil, Plus, Search, Sun, Trash2, LayoutGrid, Layers, Calendar } from "lucide-react";
import { Alert, Badge, Card, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Avatar, AvatarGroup } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox, Radio } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { PriorityGlyph, StatusDot, TypeGlyph } from "@/components/ui/glyphs";
import { Kbd } from "@/components/ui/kbd";
import { Modal } from "@/components/ui/modal";
import { PageHeader, SectionHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="grid gap-3"><h2 className="border-b border-border pb-2 text-[13px] font-medium text-muted-foreground">{title}</h2>{children}</section>;
}

export default function View() {
  const [dark, setDark] = useState(false);
  const [on, setOn] = useState(true);
  const [seg, setSeg] = useState<"list" | "board" | "calendar">("list");
  const [modal, setModal] = useState(false);
  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen bg-background text-foreground">
        <div className="sticky top-0 z-20 flex items-center gap-4 border-b border-border bg-background/90 px-6 py-3 backdrop-blur">
          <span className="font-heading text-[15px] font-medium">Components</span><Badge tone="mono">real tokens</Badge>
          <span className="flex-1" />
          <Segmented label="Theme" value={dark ? "dark" : "light"} onChange={(v) => setDark(v === "dark")} options={[{ value: "light", label: "Light", icon: <Sun /> }, { value: "dark", label: "Dark", icon: <Moon /> }]} />
        </div>
        <main className="mx-auto grid max-w-5xl gap-12 px-6 py-10">
          <PageHeader title="Component library" description="Every component here is the one the app uses. Press Tab to move through them and see the focus ring." actions={<><Button variant="secondary"><ListFilter /> Filter</Button><Button><Plus /> New task</Button></>} />

          <Block title="Buttons">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="ghost">Ghost</Button><Button variant="danger"><Trash2 /> Delete</Button><Button variant="danger-ghost">Remove</Button><Button variant="link">Learn more</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button><Button>Default</Button><Button size="lg">Large</Button>
              <Tooltip content="Filter" shortcut="F"><Button variant="secondary" size="icon" aria-label="Filter"><ListFilter /></Button></Tooltip>
              <Button variant="secondary" size="icon-sm" aria-label="Add"><Plus /></Button><Button disabled>Disabled</Button><Button loading>Saving</Button><Button variant="secondary" loading>Loading</Button>
            </div>
          </Block>

          <Block title="Fields">
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="grid content-start gap-4">
                <Field label="Title" htmlFor="c1"><Input id="c1" placeholder="What needs to be done?" /></Field>
                <Field label="Email" htmlFor="c2" error="Enter a full email address."><Input id="c2" defaultValue="bea@" /></Field>
                <Field label="Disabled" htmlFor="c3"><Input id="c3" disabled defaultValue="Read only" /></Field>
              </Card>
              <Card className="grid content-start gap-4">
                <Field label="Status" htmlFor="c4"><Select id="c4" defaultValue="p" className="w-full"><option value="t">To do</option><option value="p">In progress</option><option value="d">Done</option></Select></Field>
                <Field label="Description" htmlFor="c5" hint="Markdown is supported."><Textarea id="c5" placeholder="Add details" /></Field>
                <div className="flex flex-wrap items-center gap-5"><Checkbox label="Notify me" defaultChecked /><Checkbox label="Private" /><Checkbox label="Disabled" disabled /><Radio name="r" label="Sprint" defaultChecked /><Radio name="r" label="Backlog" /></div>
                <label className="flex items-center gap-3 text-sm"><Switch checked={on} onCheckedChange={setOn} aria-label="Email notifications" /> Email notifications {on ? "on" : "off"}</label>
              </Card>
            </div>
          </Block>

          <Block title="Navigation">
            <div className="flex flex-wrap items-center gap-4">
              <Segmented label="View" value={seg} onChange={setSeg} options={[{ value: "list", label: "List", icon: <Layers /> }, { value: "board", label: "Board", icon: <LayoutGrid /> }, { value: "calendar", label: "Calendar", icon: <Calendar /> }]} />
              <DropdownMenu><DropdownMenuTrigger asChild><Button variant="secondary">Actions</Button></DropdownMenuTrigger>
                <DropdownMenuContent><DropdownMenuItem icon={<Pencil />} shortcut="E">Edit</DropdownMenuItem><DropdownMenuItem icon={<Copy />} shortcut="⌘L">Copy link</DropdownMenuItem><DropdownMenuItem icon={<GitBranch />}>Create branch</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem icon={<Trash2 />} danger>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
            </div>
            <Tabs defaultValue="details"><TabsList><TabsTrigger value="details">Details</TabsTrigger><TabsTrigger value="comments" count={4}>Comments</TabsTrigger><TabsTrigger value="activity">Activity</TabsTrigger><TabsTrigger value="files" count={2}>Files</TabsTrigger></TabsList>
              <TabsContent value="details" className="pt-4 text-sm text-muted-foreground">Details panel</TabsContent><TabsContent value="comments" className="pt-4 text-sm text-muted-foreground">Comments panel</TabsContent><TabsContent value="activity" className="pt-4 text-sm text-muted-foreground">Activity panel</TabsContent><TabsContent value="files" className="pt-4 text-sm text-muted-foreground">Files panel</TabsContent></Tabs>
          </Block>

          <Block title="Feedback">
            <div className="grid gap-3 sm:grid-cols-2">
              <Alert variant="info" title="Sprint planning opens Monday">Move tasks into the sprint before then.</Alert>
              <Alert variant="success" title="Release 2.4 shipped">12 tasks done, 2 moved to 2.5.</Alert>
              <Alert variant="warning" title="3 tasks are overdue">Reschedule them or move them out of this sprint.</Alert>
              <Alert variant="error" title="Could not save the task">You are offline. Your changes will retry.</Alert>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => toast("Task created", { tone: "success", description: "SYN-412 is in the backlog." })}>Show success toast</Button>
              <Button variant="secondary" onClick={() => toast("Could not save", { tone: "error", description: "Check your connection." })}>Show error toast</Button>
              <Button variant="secondary" onClick={() => setModal(true)}>Open dialog</Button>
            </div>
            {modal ? <Modal title="Delete this task?" description="SYN-118 and its 3 subtasks will be removed. This cannot be undone." onClose={() => setModal(false)}>
              <Field label="Type the key to confirm" htmlFor="c6"><Input id="c6" placeholder="SYN-118" /></Field>
              <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button variant="danger" onClick={() => setModal(false)}>Delete task</Button></div>
            </Modal> : null}
            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="grid gap-3"><Skeleton className="h-3.5 w-3/5" /><Skeleton className="h-3" /><Skeleton className="h-3 w-4/5" /><Skeleton className="h-8" /></Card>
              <Card><EmptyState icon={<Inbox />} title="Nothing assigned to you" action={<Button variant="secondary" size="sm">Browse the backlog</Button>}>New tasks you are assigned show up here.</EmptyState></Card>
              <Card className="grid content-center gap-4">
                <div><div className="mb-2 flex justify-between text-[13px]"><span>Sprint 14</span><span className="font-mono text-xs text-muted-foreground">18 of 24</span></div><Progress label="Sprint 14" value={18} max={24} /></div>
                <div><div className="mb-2 flex justify-between text-[13px]"><span>Release 2.4</span><span className="font-mono text-xs text-muted-foreground">Complete</span></div><Progress label="Release 2.4" value={1} max={1} tone="success" /></div>
              </Card>
            </div>
          </Block>

          <Block title="Data">
            <div className="flex flex-wrap items-center gap-6">
              <StatusDot name="To do" /><StatusDot name="In progress" color="var(--info)" /><StatusDot name="In review" color="var(--warning)" /><StatusDot name="Done" color="var(--success)" />
              <PriorityGlyph priority="URGENT" /><PriorityGlyph priority="HIGH" /><PriorityGlyph priority="MEDIUM" /><PriorityGlyph priority="LOW" />
              <span className="flex gap-2"><TypeGlyph type="TASK" /><TypeGlyph type="BUG" /><TypeGlyph type="STORY" /><TypeGlyph type="EPIC" /><TypeGlyph type="SUBTASK" /></span>
              <Badge>backend</Badge><Badge tone="accent">New</Badge><Badge tone="danger">Blocked</Badge><Badge tone="mono">v2.4</Badge>
              <span className="flex items-center gap-2"><Kbd>⌘</Kbd><Kbd>K</Kbd><span className="text-sm text-muted-foreground">to search</span></span>
              <span className="flex items-center gap-4"><Avatar name="Bea Lopez" size={24} rounded="full" /><Avatar name="Acme" /><AvatarGroup names={["Ann Lee", "Bea Lopez", "Cy Dunn", "Di Ruiz", "Ed Poe"]} /></span>
            </div>
            <SectionHeader title="Sprint 14" description="Open tasks" actions={<Button size="sm" variant="secondary"><Search /> Search</Button>} />
            <Card className="overflow-hidden p-0">
              <Table>
                <THead><tr><TH>Task</TH><TH>Status</TH><TH>Priority</TH><TH className="text-right">Points</TH></tr></THead>
                <TBody>
                  {[["TASK", "SYN-118", "Retry failed webhook deliveries", "In progress", "var(--info)", "HIGH", "5"], ["BUG", "SYN-121", "Board column count wrong after filter", "Blocked", "var(--danger)", "URGENT", "2"], ["STORY", "SYN-97", "Export a project to CSV", "To do", undefined, "MEDIUM", "8"]].map(([t, k, title, st, col, p, pts]) => (
                    <TR key={k}><TD><span className="flex items-center gap-2.5"><TypeGlyph type={t as "TASK"} /><span className="font-mono text-xs text-text-subtle">{k}</span><span className="font-medium">{title}</span></span></TD><TD><StatusDot name={st as string} color={col} /></TD><TD><PriorityGlyph priority={p as "HIGH"} /></TD><TD className="text-right tabular-nums">{pts}</TD></TR>
                  ))}
                </TBody>
              </Table>
            </Card>
          </Block>
        </main>
      </div>
    </div>
  );
}
