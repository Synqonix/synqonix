"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown, ArrowUp, AtSign, Bell, Bookmark, Bug, Calendar, CircleAlert, CircleCheck, ChevronDown, Clock, Copy, Ellipsis, Flag,
  GitBranch, Hash, House, Inbox, Info, Layers, LayoutGrid, ListFilter, Lock, Minus, Paperclip, Pencil, Plus, Search, Send, Settings,
  Smile, SquareCheck, Trash2, TriangleAlert, X, Zap, MessageSquare, Link2, Users,
} from "lucide-react";
import { RAMPS, STEPS, contrast, toHex, type RampKey } from "./tokens";

function Sec({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="ds-sec" id={id} aria-labelledby={`${id}-h`}>
      <header><h2 id={`${id}-h`}>{title}</h2>{intro ? <p>{intro}</p> : null}</header>
      {children}
    </section>
  );
}

// ---------------------------------------------------------------- colour

const SEMANTIC: [string, string, string][] = [
  ["Page background", "--bg", "Behind everything"], ["Surface", "--surface", "Cards, inputs, menus"], ["Surface sunken", "--surface-sunken", "Table headers, columns, wells"],
  ["Border", "--border", "Hairlines between things"], ["Border strong", "--border-strong", "Outlined buttons, dividers"], ["Control border", "--control-border", "Inputs, checkboxes (3:1)"],
  ["Text", "--text", "Primary text"], ["Text secondary", "--text-2", "Supporting text"], ["Text subtle", "--text-3", "Hints, placeholders, meta"],
  ["Accent", "--accent", "Primary action, selection"], ["Accent soft", "--accent-soft", "Selected chips, highlights"], ["Selected row", "--selected", "Chosen list row"],
  ["Success", "--success-solid", "Done, online, positive"], ["Warning", "--warning-solid", "At risk, attention"], ["Danger", "--danger-solid", "Errors, destructive"], ["Info", "--info-solid", "Neutral news, links to status"],
];

const PAIRS: [string, string, string, string][] = [
  ["Body text", "--text", "--bg", "text"], ["Secondary text", "--text-2", "--bg", "text"], ["Subtle text", "--text-3", "--bg", "text"], ["Text on surface", "--text", "--surface", "text"],
  ["Secondary on sunken", "--text-2", "--surface-sunken", "text"], ["Link and accent text", "--accent-text", "--bg", "text"],
  ["Primary button", "--on-accent", "--accent", "text"], ["Primary button hover", "--on-accent", "--accent-hover", "text"],
  ["Success badge", "--success-text", "--success-soft", "text"], ["Warning badge", "--warning-text", "--warning-soft", "text"], ["Danger badge", "--danger-text", "--danger-soft", "text"], ["Info badge", "--info-text", "--info-soft", "text"],
  ["Success solid", "--success-on", "--success-solid", "text"], ["Warning solid", "--warning-on", "--warning-solid", "text"], ["Danger solid", "--danger-on", "--danger-solid", "text"], ["Info solid", "--info-on", "--info-solid", "text"],
  ["Sidebar text", "--nav-fg", "--nav-bg", "text"], ["Sidebar muted", "--nav-muted", "--nav-bg", "ui"], ["Sidebar active", "--nav-active-fg", "--nav-active", "text"],
  ["Input and checkbox border", "--control-border", "--surface", "ui"], ["Focus ring", "--focus", "--bg", "ui"],
];

function ContrastTable() {
  const ref = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<{ name: string; fg: string; bg: string; ratio: number; need: number }[]>([]);
  useEffect(() => {
    const root = ref.current?.closest(".ds") as HTMLElement | null;
    if (!root) return;
    const resolve = (v: string, prop: "color" | "backgroundColor") => {
      const s = document.createElement("span");
      s.style[prop] = `var(${v})`;
      root.appendChild(s);
      const c = getComputedStyle(s)[prop];
      s.remove();
      return toHex(c);
    };
    const run = () => setRows(PAIRS.map(([name, f, b, kind]) => { const fg = resolve(f, "color"), bg = resolve(b, "backgroundColor"); return { name, fg, bg, ratio: contrast(fg, bg), need: kind === "text" ? 4.5 : 3 }; }));
    run();
    const mo = new MutationObserver(run);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-direction"] });
    return () => mo.disconnect();
  }, []);
  const bad = rows.filter((r) => r.ratio < r.need).length;
  return (
    <div ref={ref}>
      <p className="muted" style={{ marginBottom: 12 }}>
        Measured live from the tokens in the current theme and direction. Text needs 4.5:1, controls and borders 3:1.{" "}
        {rows.length ? <b className={bad ? "fail" : "pass"}>{bad ? `${bad} pair(s) below target` : "All pairs pass"}</b> : null}
      </p>
      <div className="ds-card flat">
        <div className="ds-ctr">
          {rows.map((r) => (
            <FragmentRow key={r.name} {...r} />
          ))}
        </div>
      </div>
    </div>
  );
}

function FragmentRow({ name, fg, bg, ratio, need }: { name: string; fg: string; bg: string; ratio: number; need: number }) {
  return (
    <>
      <span>{name}</span>
      <span className="sample" style={{ color: fg, background: bg, border: "1px solid var(--border)" }}>Aa 123</span>
      <span className={ratio >= need ? "pass num" : "fail num"}>{ratio.toFixed(1)}:1 {ratio >= need ? "✓" : `✗ (needs ${need})`}</span>
    </>
  );
}

export function Colour() {
  return (
    <Sec id="colour" title="Colour" intro="All 54 steps of the brand palette. Components use the semantic tokens below, never a raw step, so each theme picks its own.">
      <div className="ds-sub">Palette</div>
      {(Object.keys(RAMPS) as RampKey[]).map((k) => (
        <div className="ds-ramp" key={k}>
          <span className="lbl">{RAMPS[k].name}</span>
          {STEPS.map((s, i) => (
            <div key={s} title={RAMPS[k].values[i]}>
              <div className="ds-sw" style={{ background: `var(--${k}-${s})` }} />
              <small>{s}</small>
            </div>
          ))}
        </div>
      ))}
      <div className="ds-sub">Semantic tokens (follow the theme)</div>
      <div className="ds-card flat">
        {SEMANTIC.map(([name, v, use]) => (
          <div className="ds-tok" key={v}>
            <span className="chip" style={{ background: `var(${v})` }} />
            <span><b>{name}</b><br /><span className="subtle" style={{ fontSize: 12 }}>{use}</span></span>
            <code>{v}</code>
          </div>
        ))}
      </div>
      <div className="ds-sub">Contrast check</div>
      <ContrastTable />
    </Sec>
  );
}

// ---------------------------------------------------------------- type

export function Typography() {
  const rows: [string, string, string][] = [
    ["Display", "t-display", "Sprint 14 is on track"], ["Title", "t-title", "Plan the next release"], ["Heading", "t-heading", "Acceptance criteria"],
    ["Body", "t-body", "Moves the task to In Progress, assigns you and starts the timer. Branches are only created when you ask."],
    ["Small", "t-small", "Updated 3 minutes ago by Bea"], ["Caption", "t-caption", "5 points · due Fri 12 Dec"], ["Label", "t-label", "Assignee"],
  ];
  const meta: Record<string, string> = { Display: "Jakarta 700 · 28/36", Title: "Jakarta 600 · 20/28", Heading: "Jakarta 600 · 16/24", Body: "Inter 400 · 14/20", Small: "Inter 400 · 13/18", Caption: "Inter 500 · 12/16", Label: "Inter 600 · 12/16 caps" };
  return (
    <Sec id="type" title="Typography" intro="Plus Jakarta Sans for headings and buttons, Inter for everything else. Figures are tabular so times and points line up in columns.">
      <div className="ds-card flat">
        {rows.map(([n, c, sample]) => (
          <div className="ds-type" key={n}><span className="meta">{n}<br />{meta[n]}</span><span className={c}>{sample}</span></div>
        ))}
        <div className="ds-type"><span className="meta">Tabular<br />Inter · tnum</span><span className="t-body num">1:05:00 &nbsp; 12:30:15 &nbsp; 118 pts &nbsp; 7.5 h</span></div>
        <div className="ds-type"><span className="meta">Code</span><span className="mono">SYN-123: Add retry to the webhook sender</span></div>
      </div>
    </Sec>
  );
}

// ---------------------------------------------------------------- scales

export function Scales() {
  return (
    <Sec id="scales" title="Space, radius, elevation" intro="A 4 px grid, four radii, three elevations. Only things that float cast a shadow; everything else is a hairline.">
      <div className="ds-grid c3">
        <div className="ds-card">
          <h3 style={{ marginBottom: 12 }}>Spacing</h3>
          <div className="ds-space">
            {[4, 8, 12, 16, 24, 32, 48].map((n) => (
              <div key={n} style={{ textAlign: "center" }}><i style={{ width: n, height: n }} /><div className="subtle mono" style={{ marginTop: 6 }}>{n}</div></div>
            ))}
          </div>
        </div>
        <div className="ds-card">
          <h3 style={{ marginBottom: 12 }}>Radius</h3>
          <div className="ds-row">
            {[["sm", "--r-sm"], ["md", "--r-md"], ["lg", "--r-lg"], ["xl", "--r-xl"]].map(([n, v]) => (
              <div key={n} style={{ textAlign: "center" }}><div className="ds-rad" style={{ borderRadius: `var(${v})`, width: 56 }} /><div className="subtle mono" style={{ marginTop: 6 }}>{n}</div></div>
            ))}
          </div>
        </div>
        <div className="ds-card">
          <h3 style={{ marginBottom: 12 }}>Elevation</h3>
          <div className="ds-grid" style={{ gap: 10 }}>
            {[["0 · hairline", "none"], ["1 · cards", "var(--shadow-1)"], ["2 · menus", "var(--shadow-2)"], ["3 · modals, toasts", "var(--shadow-3)"]].map(([n, s]) => (
              <div key={n} className="ds-elev" style={{ boxShadow: s, height: 40 }}>{n}</div>
            ))}
          </div>
        </div>
      </div>
    </Sec>
  );
}

// ---------------------------------------------------------------- controls

export function Controls() {
  const [on, setOn] = useState(true);
  const [seg, setSeg] = useState("list");
  const [tab, setTab] = useState("details");
  return (
    <Sec id="controls" title="Controls" intro="Each control has default, hover, focus, disabled and error or loading states. Press Tab to see the focus ring.">
      <div className="ds-sub">Buttons</div>
      <div className="ds-card flat">
        <div className="ds-row" style={{ marginBottom: 14 }}>
          <button className="btn primary"><Plus /> New task</button><button className="btn secondary">Cancel</button><button className="btn ghost">Skip</button>
          <button className="btn danger"><Trash2 /> Delete</button><button className="btn danger-ghost">Remove</button><button className="btn link">Learn more</button>
        </div>
        <div className="ds-row" style={{ marginBottom: 14 }}>
          <button className="btn primary sm">Small</button><button className="btn primary">Default</button><button className="btn primary lg">Large</button>
          <button className="btn secondary icon" aria-label="Filter"><ListFilter /></button><button className="btn ghost icon" aria-label="More"><Ellipsis /></button>
          <button className="btn secondary sm icon" aria-label="Add"><Plus /></button>
        </div>
        <div className="ds-row">
          <button className="btn primary" disabled>Disabled</button><button className="btn secondary" disabled>Disabled</button>
          <button className="btn primary loading">Saving</button><button className="btn secondary loading">Loading</button>
        </div>
      </div>

      <div className="ds-sub">Fields</div>
      <div className="ds-grid c2">
        <div className="ds-card flat" style={{ display: "grid", gap: 16 }}>
          <div className="field"><label htmlFor="d1">Title</label><input id="d1" className="input" placeholder="What needs to be done?" /></div>
          <div className="field"><label htmlFor="d2">Project</label><div className="input-wrap"><Search aria-hidden /><input id="d2" className="input" placeholder="Search projects" /><span className="kbd">/</span></div></div>
          <div className="field"><label htmlFor="d3">Email</label><input id="d3" className="input invalid" defaultValue="bea@" aria-invalid /><span className="err"><CircleAlert size={14} aria-hidden /> Enter a full email address.</span></div>
          <div className="field"><label htmlFor="d4">Disabled</label><input id="d4" className="input" disabled defaultValue="Read only" /></div>
        </div>
        <div className="ds-card flat" style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <div className="field"><label htmlFor="d5">Status</label><select id="d5" className="select" defaultValue="progress"><option value="todo">To do</option><option value="progress">In progress</option><option value="done">Done</option></select></div>
          <div className="field"><label htmlFor="d6">Description</label><textarea id="d6" className="textarea" placeholder="Add details, paste a link, or @mention someone" /><span className="hint">Markdown is supported.</span></div>
          <div className="ds-row" style={{ gap: 20 }}>
            <label className="ck"><input type="checkbox" defaultChecked /><span>Notify me</span></label>
            <label className="ck"><input type="checkbox" /><span>Private</span></label>
            <label className="ck"><input type="checkbox" disabled /><span>Disabled</span></label>
            <label className="ck"><input type="radio" name="r" defaultChecked /><span>Sprint</span></label>
            <label className="ck"><input type="radio" name="r" /><span>Backlog</span></label>
          </div>
          <div className="ds-row">
            <button className="switch" role="switch" aria-checked={on} aria-label="Email notifications" onClick={() => setOn(!on)} />
            <span>Email notifications {on ? "on" : "off"}</span>
          </div>
        </div>
      </div>

      <div className="ds-sub">Navigation controls</div>
      <div className="ds-card flat" style={{ display: "grid", gap: 20 }}>
        <div className="ds-row">
          <div className="seg" role="group" aria-label="View">
            {[["list", "List", Layers], ["board", "Board", LayoutGrid], ["calendar", "Calendar", Calendar]].map(([k, l, I]) => {
              const Icon = I as typeof Layers;
              return <button key={k as string} aria-pressed={seg === k} onClick={() => setSeg(k as string)}><Icon aria-hidden /> {l as string}</button>;
            })}
          </div>
        </div>
        <div className="tabs" role="tablist">
          {[["details", "Details", null], ["comments", "Comments", 4], ["activity", "Activity", null], ["files", "Files", 2]].map(([k, l, c]) => (
            <button key={k as string} role="tab" aria-selected={tab === k} onClick={() => setTab(k as string)}>{l as string}{c ? <span className="count">{c as number}</span> : null}</button>
          ))}
        </div>
      </div>
    </Sec>
  );
}

// ---------------------------------------------------------------- feedback

export function Feedback() {
  return (
    <Sec id="feedback" title="Feedback and overlays" intro="Colour is never the only signal; every status also has an icon or a word.">
      <div className="ds-sub">Callouts</div>
      <div className="ds-grid c2">
        <div className="callout info"><Info /><div><b>Sprint planning opens Monday</b><p>Move tasks into the sprint before then.</p></div></div>
        <div className="callout success"><CircleCheck /><div><b>Release 2.4 shipped</b><p>12 tasks done, 2 moved to 2.5.</p></div></div>
        <div className="callout warning"><TriangleAlert /><div><b>3 tasks are overdue</b><p>Reschedule them or move them out of this sprint.</p></div></div>
        <div className="callout danger"><CircleAlert /><div><b>Could not save the task</b><p>You are offline. Your changes are kept and will retry.</p></div></div>
      </div>

      <div className="ds-sub">Toast, tooltip, menu</div>
      <div className="ds-grid c3" style={{ alignItems: "start" }}>
        <div className="toast"><CircleCheck aria-hidden /><div><b>Task created</b><p>SYN-412 is in the backlog.</p></div><button className="btn ghost icon sm" aria-label="Dismiss"><X /></button></div>
        <div style={{ display: "grid", gap: 14, justifyItems: "start" }}>
          <span className="tip">Start timer <span className="kbd" style={{ marginLeft: 6 }}>T</span></span>
          <div className="ds-row"><span className="muted t-small">Shown on hover and keyboard focus</span></div>
        </div>
        <div className="menu" role="menu">
          <button role="menuitem" className="on"><Pencil /> Edit <span className="kbd">E</span></button>
          <button role="menuitem"><Copy /> Copy link <span className="kbd">⌘ L</span></button>
          <button role="menuitem"><GitBranch /> Create branch</button>
          <hr />
          <button role="menuitem" className="danger"><Trash2 /> Delete</button>
        </div>
      </div>

      <div className="ds-sub">Modal</div>
      <div className="modal-backdrop">
        <div className="modal" role="dialog" aria-labelledby="dm">
          <header><h3 id="dm">Delete this task?</h3><button className="btn ghost icon sm" aria-label="Close"><X /></button></header>
          <div className="body"><p>SYN-118 and its 3 subtasks will be removed. This cannot be undone.</p>
            <div className="field"><label htmlFor="dc">Type the key to confirm</label><input id="dc" className="input" placeholder="SYN-118" /></div></div>
          <footer><button className="btn secondary">Cancel</button><button className="btn danger">Delete task</button></footer>
        </div>
      </div>

      <div className="ds-sub">Loading, empty, progress</div>
      <div className="ds-grid c3">
        <div className="ds-card" style={{ display: "grid", gap: 10 }}>
          <div className="skel" style={{ height: 14, width: "60%" }} /><div className="skel" style={{ height: 12 }} /><div className="skel" style={{ height: 12, width: "85%" }} /><div className="skel" style={{ height: 32, marginTop: 6 }} />
        </div>
        <div className="ds-card"><div className="empty"><span className="ico"><Inbox aria-hidden /></span><h3>Nothing assigned to you</h3><p>New tasks you are assigned show up here.</p><button className="btn secondary sm">Browse the backlog</button></div></div>
        <div className="ds-card" style={{ display: "grid", gap: 14, alignContent: "center" }}>
          <div><div className="ds-row" style={{ justifyContent: "space-between", marginBottom: 6 }}><span className="t-small">Sprint 14</span><span className="t-caption num">18 of 24 done</span></div><div className="progress"><i style={{ width: "75%" }} /></div></div>
          <div><div className="ds-row" style={{ justifyContent: "space-between", marginBottom: 6 }}><span className="t-small">Release 2.4</span><span className="t-caption num">Complete</span></div><div className="progress ok"><i style={{ width: "100%" }} /></div></div>
        </div>
      </div>
    </Sec>
  );
}

// ---------------------------------------------------------------- data display

function Typ({ t }: { t: "task" | "bug" | "story" | "epic" | "sub" }) {
  const I = { task: SquareCheck, bug: Bug, story: Bookmark, epic: Zap, sub: Minus }[t];
  return <span className={`typ ${t}`} title={t}><I aria-hidden /></span>;
}
function Pri({ p }: { p: "urgent" | "high" | "medium" | "low" }) {
  const I = { urgent: Flag, high: ArrowUp, medium: Minus, low: ArrowDown }[p];
  return <span className={`pri ${p}`}><I aria-hidden /> {p[0].toUpperCase() + p.slice(1)}</span>;
}
const Av = ({ i, c, s }: { i: string; c: string; s?: string }) => <span className={`avatar ${c} ${s ?? ""}`} title={i}>{i}</span>;

export function DataDisplay() {
  return (
    <Sec id="data" title="Data display" intro="Status is a dot and a word. Types and priorities are outline icons. The table is the base of every list.">
      <div className="ds-grid c2">
        <div className="ds-card flat" style={{ display: "grid", gap: 16 }}>
          <div><div className="ds-sub">Status</div><div className="ds-row"><span className="badge"><i />To do</span><span className="badge info"><i />In progress</span><span className="badge warning"><i />In review</span><span className="badge success"><i />Done</span><span className="badge danger"><i />Blocked</span></div></div>
          <div><div className="ds-sub">Priority</div><div className="ds-row" style={{ gap: 16 }}><Pri p="urgent" /><Pri p="high" /><Pri p="medium" /><Pri p="low" /></div></div>
          <div><div className="ds-sub">Type</div><div className="ds-row"><Typ t="task" /><Typ t="bug" /><Typ t="story" /><Typ t="epic" /><Typ t="sub" /><span className="subtle">task, bug, story, epic, subtask</span></div></div>
          <div><div className="ds-sub">Labels</div><div className="labels"><span className="lbl-chip">frontend</span><span className="lbl-chip">design</span><span className="lbl-chip">quick win</span><span className="lbl-chip">needs spec</span></div></div>
        </div>
        <div className="ds-card flat" style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <div><div className="ds-sub">Avatars</div><div className="ds-row"><Av i="BE" c="av-a" s="sm" /><Av i="BE" c="av-a" /><Av i="AK" c="av-b" /><Av i="MJ" c="av-c presence" /><Av i="SL" c="av-d lg" /><span className="avatars"><Av i="BE" c="av-a" /><Av i="AK" c="av-b" /><Av i="MJ" c="av-c" /><Av i="+4" c="av-f" /></span></div></div>
          <div><div className="ds-sub">Counts and keycaps</div><div className="ds-row"><span className="count-pill">3</span><span className="count-pill hot">24</span><span className="kbd">⌘</span><span className="kbd">K</span><span className="subtle">to search</span></div></div>
          <div><div className="ds-sub">Key</div><div className="ds-row"><span className="key">SYN-118</span><span className="key">WEB-7</span></div></div>
        </div>
      </div>
      <div className="ds-sub">Table</div>
      <div className="ds-card tight">
        <table className="tbl">
          <thead><tr><th>Task</th><th>Status</th><th>Priority</th><th>Assignee</th><th className="num" style={{ textAlign: "right" }}>Points</th><th>Due</th></tr></thead>
          <tbody>
            {[
              ["task", "SYN-118", "Retry failed webhook deliveries", "info", "In progress", "high", "BE", "av-a", "5", "Fri 12 Dec"],
              ["bug", "SYN-121", "Board column count wrong after filter", "danger", "Blocked", "urgent", "AK", "av-b", "2", "Overdue"],
              ["story", "SYN-97", "Export a project to CSV", "", "To do", "medium", "MJ", "av-c", "8", "Mon 15 Dec"],
              ["task", "SYN-103", "Rate limit the search endpoint", "success", "Done", "low", "SL", "av-d", "3", "Done"],
            ].map(([t, k, title, tone, status, p, who, c, pts, due]) => (
              <tr key={k}>
                <td><div className="cell"><Typ t={t as "task"} /><span className="key">{k}</span><span className="title">{title}</span></div></td>
                <td><span className={`badge ${tone}`}><i />{status}</span></td>
                <td><Pri p={p as "high"} /></td>
                <td><div className="cell"><Av i={who} c={c} s="sm" /></div></td>
                <td className="num" style={{ textAlign: "right" }}>{pts}</td>
                <td className={due === "Overdue" ? "fail" : "muted"}>{due}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Sec>
  );
}

// ---------------------------------------------------------------- patterns

const ROWS: [string, "task" | "bug" | "story" | "epic", string, string, string, "urgent" | "high" | "medium" | "low", string, string, string, boolean?, boolean?][] = [
  ["SYN-118", "task", "Retry failed webhook deliveries", "In progress", "info", "high", "BE", "av-a", "Fri", false],
  ["SYN-121", "bug", "Board column count wrong after filter", "Blocked", "danger", "urgent", "AK", "av-b", "Late", false, true],
  ["SYN-124", "story", "Export a project to CSV", "In progress", "info", "medium", "MJ", "av-c", "Mon", false],
  ["SYN-103", "task", "Rate limit the search endpoint", "Done", "success", "low", "SL", "av-d", "Done", true],
];

function Shell() {
  const [sel, setSel] = useState("SYN-118");
  return (
    <div className="shell">
      <div className="rail">
        <div className="logo" aria-hidden>S</div>
        <button aria-current aria-label="Home"><House /></button><button aria-label="Chat"><MessageSquare /></button><button aria-label="Inbox"><Bell /></button><button aria-label="People"><Users /></button>
        <span className="sp" /><button aria-label="Settings"><Settings /></button>
      </div>
      <nav className="side" aria-label="Workspace">
        <div className="ws">Acme Engineering <ChevronDown aria-hidden /></div>
        <a href="#patterns" aria-current><House aria-hidden /> Home</a><a href="#patterns"><SquareCheck aria-hidden /> My tasks <span className="count-pill">6</span></a><a href="#patterns"><Inbox aria-hidden /> Inbox</a>
        <div className="grp">Projects</div>
        <a href="#patterns"><LayoutGrid aria-hidden /> Web app</a><a href="#patterns"><LayoutGrid aria-hidden /> API</a><a href="#patterns"><LayoutGrid aria-hidden /> Mobile</a>
        <div className="grp">Channels</div>
        <a href="#patterns" className="unread"><Hash aria-hidden /> general <span className="count-pill hot">2</span></a><a href="#patterns"><Hash aria-hidden /> releases</a><a href="#patterns"><Lock aria-hidden /> leads</a>
      </nav>
      <div className="mainp">
        <div className="bar">
          <span className="crumb">Web app <span className="subtle">/</span> <span>Sprint 14</span></span><span className="sp" />
          <div className="input-wrap"><Search aria-hidden /><input className="input" placeholder="Search" aria-label="Search" /><span className="kbd">⌘K</span></div>
          <button className="btn primary sm"><Plus /> New task</button>
        </div>
        <div className="toolbar">
          <div className="seg" role="group" aria-label="View"><button aria-pressed><Layers aria-hidden /> List</button><button aria-pressed={false}><LayoutGrid aria-hidden /> Board</button></div>
          <button className="btn secondary sm"><ListFilter /> Filter</button><button className="btn ghost sm">Group: Status</button>
        </div>
        <div className="list">
          <div className="grouph"><ChevronDown size={14} aria-hidden /> In progress <span className="count">3</span></div>
          {ROWS.map(([k, t, title, status, tone, p, who, c, due, done, late]) => (
            <div key={k} className={`trow ${sel === k ? "sel" : ""} ${done ? "done" : ""}`} onClick={() => setSel(k)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setSel(k)}>
              <label className="ck" onClick={(e) => e.stopPropagation()}><input type="checkbox" defaultChecked={!!done} aria-label={`Complete ${k}`} /></label>
              <Typ t={t} /><span className="key">{k}</span><span className="title">{title}</span>
              <span className={`badge ${tone}`}><i />{status}</span><Pri p={p} /><span className={`due num ${late ? "late" : ""}`}>{due}</span><Av i={who} c={c} s="sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BoardPattern() {
  const cols: [string, string, [string, "task" | "bug" | "story", string, "urgent" | "high" | "medium" | "low", string, string, string[]][]][] = [
    ["To do", "", [["SYN-97", "story", "Export a project to CSV", "medium", "MJ", "av-c", ["backend"]], ["SYN-130", "task", "Empty states for lists", "low", "SL", "av-d", ["design"]]]],
    ["In progress", "info", [["SYN-118", "task", "Retry failed webhook deliveries", "high", "BE", "av-a", ["backend"]], ["SYN-124", "story", "Calendar drag to reschedule", "medium", "AK", "av-b", ["frontend", "design"]]]],
    ["In review", "warning", [["SYN-121", "bug", "Board column count wrong after filter", "urgent", "AK", "av-b", ["frontend"]]]],
    ["Done", "success", [["SYN-103", "task", "Rate limit the search endpoint", "low", "SL", "av-d", ["backend"]]]],
  ];
  return (
    <div className="board">
      {cols.map(([name, tone, cards]) => (
        <div className="col" key={name}>
          <header><span className={`badge ${tone}`}><i />{name}</span><span className="n num">{cards.length}</span><button className="btn ghost icon sm" aria-label={`Add to ${name}`}><Plus /></button></header>
          {cards.map(([k, t, title, p, who, c, labels], i) => (
            <div className={`tcard ${name === "In progress" && i === 1 ? "drag" : ""}`} key={k}>
              <div className="ds-row" style={{ gap: 8 }}><Typ t={t} /><span className="key">{k}</span></div>
              <div className="t">{title}</div>
              <div className="labels">{labels.map((l) => <span className="lbl-chip" key={l} style={{ background: "var(--accent-soft)", color: "var(--accent-text)" }}>{l}</span>)}</div>
              <div className="meta"><Pri p={p} /><span className="sp" /><span className="t-caption"><Paperclip size={12} aria-hidden /> 2</span><Av i={who} c={c} s="sm" /></div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Detail() {
  return (
    <div className="ds-card tight">
      <div className="detail">
        <div className="main">
          <div className="ds-row" style={{ gap: 8 }}><Typ t="task" /><span className="key">SYN-118</span><span className="badge info"><i />In progress</span></div>
          <h1>Retry failed webhook deliveries</h1>
          <div className="t-body muted">Deliveries that return 5xx or time out are retried up to 6 times with exponential backoff. After the last attempt the delivery is marked failed and the owner is notified.</div>
          <div>
            <div className="ds-row" style={{ justifyContent: "space-between", marginBottom: 6 }}><h3 className="t-heading">Checklist</h3><span className="t-caption num">2 of 4</span></div>
            <div className="progress" style={{ marginBottom: 8 }}><i style={{ width: "50%" }} /></div>
            {[["Backoff schedule", true], ["Persist attempts", true], ["Notify owner on final failure", false], ["Document in the API guide", false]].map(([l, d]) => (
              <label className={`check ck ${d ? "done" : ""}`} key={l as string}><input type="checkbox" defaultChecked={d as boolean} /><span>{l as string}</span></label>
            ))}
          </div>
          <div>
            <h3 className="t-heading" style={{ marginBottom: 12 }}>Comments</h3>
            <div className="comment"><Av i="AK" c="av-b" /><div className="bub"><div className="who"><b>Aisha Khan</b><span>2h ago</span></div><div className="t-body">Should the backoff be jittered? <span className="mention">@Bea</span> I think yes, to avoid a retry storm.</div></div></div>
            <div className="composer" style={{ marginTop: 16 }}>
              <textarea placeholder="Write a comment… use @ to mention" aria-label="Comment" />
              <footer><button className="btn ghost icon sm" aria-label="Mention"><AtSign /></button><button className="btn ghost icon sm" aria-label="Attach"><Paperclip /></button><button className="btn ghost icon sm" aria-label="Emoji"><Smile /></button><span className="sp" /><span className="kbd">⌘ ↵</span><button className="btn primary sm">Comment</button></footer>
            </div>
          </div>
        </div>
        <aside className="props" aria-label="Properties">
          <div className="prop"><span className="k">Status</span><span className="badge info" style={{ justifySelf: "start" }}><i />In progress</span></div>
          <div className="prop"><span className="k">Assignee</span><span className="cell"><Av i="BE" c="av-a" s="sm" /> Bea Lopez</span></div>
          <div className="prop"><span className="k">Priority</span><Pri p="high" /></div>
          <div className="prop"><span className="k">Due</span><span className="num">Fri 12 Dec</span></div>
          <div className="prop"><span className="k">Estimate</span><span className="num">5 points</span></div>
          <div className="prop"><span className="k">Sprint</span><span>Sprint 14</span></div>
          <div className="prop"><span className="k">Logged</span><span className="num"><Clock size={13} aria-hidden /> 3h 20m</span></div>
          <div className="prop"><span className="k">Branch</span><span className="mono"><GitBranch size={12} aria-hidden /> syn-118-retry</span></div>
          <hr style={{ border: 0, borderTop: "1px solid var(--border)", width: "100%" }} />
          <button className="btn secondary sm"><Link2 /> Link a pull request</button>
        </aside>
      </div>
    </div>
  );
}

function ChatPattern() {
  return (
    <div className="ds-card tight chat">
      <div className="bar" style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 20px", borderBottom: "1px solid var(--border)" }}>
        <b className="t-heading"># releases</b><span className="subtle">Ship notes and go/no-go</span><span style={{ flex: 1 }} />
        <span className="avatars"><Av i="BE" c="av-a" s="sm" /><Av i="AK" c="av-b" s="sm" /><Av i="MJ" c="av-c" s="sm" /></span><button className="btn ghost icon sm" aria-label="Search"><Search /></button>
      </div>
      <div className="msgs">
        <div className="dayline">Today</div>
        <div className="msg"><Av i="AK" c="av-b" /><div className="b"><div className="who"><b>Aisha Khan</b><span>9:41</span></div><div>Release branch is cut. <span className="mention">@Bea</span> can you check <code>SYN-118</code> before we tag?</div>
          <div className="taskref"><Typ t="task" /><span className="key">SYN-118</span> Retry failed webhook deliveries <span className="badge info"><i />In progress</span></div>
          <div className="reacts"><span className="react mine">👍 2</span><span className="react">🚀 1</span></div></div></div>
        <div className="msg"><Av i="BE" c="av-a" /><div className="b"><div className="who"><b>Bea Lopez</b><span>9:44</span></div><div>On it. Merging in ten minutes.</div></div></div>
      </div>
      <div style={{ padding: "0 20px 16px" }}>
        <div className="composer"><textarea placeholder="Message #releases" aria-label="Message" rows={1} /><footer><button className="btn ghost icon sm" aria-label="Attach"><Paperclip /></button><button className="btn ghost icon sm" aria-label="Emoji"><Smile /></button><span className="sp" /><button className="btn primary sm icon" aria-label="Send"><Send /></button></footer></div>
      </div>
    </div>
  );
}

function Charts() {
  // Remaining points per day; the sprint is 14 days and today is day 10.
  const actual = [40, 40, 37, 34, 34, 28, 23, 21, 15, 11];
  const W = 760, H = 240, L = 44, R = 20, T = 20, B = 32;
  const x = (d: number) => L + (d / 13) * (W - L - R);
  const y = (v: number) => T + (1 - v / 44) * (H - T - B);
  // A smooth path through the actual points (monotone-ish Catmull-Rom to Bezier).
  const pts = actual.map((v, i) => [x(i), y(v)] as const);
  const path = pts.map(([px, py], i) => {
    if (i === 0) return `M${px},${py}`;
    const [p0x, p0y] = pts[i - 1], [cx] = [(p0x + px) / 2];
    return `C${cx},${p0y} ${cx},${py} ${px},${py}`;
  }).join(" ");
  const [lx, ly] = pts[pts.length - 1];
  const idealToday = 40 - (40 / 13) * 9;
  const work: [string, number][] = [["Bea Lopez", 9], ["Aisha Khan", 7], ["Mateo Jimenez", 5], ["Sofia Lindqvist", 3]];
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="ds-grid c4">
        {[["Velocity", "32 pts", "+4 pts vs last sprint", "up"], ["Completed", "18 of 24", "3 more than at this point last sprint", "up"], ["Overdue", "3", "2 more than last week", "down"], ["Scope added", "6 pts", "same as last sprint", ""]].map(([l, v, d, t]) => (
          <div className="ds-card stat" key={l}><span className="t-label">{l}</span><span className="v num">{v}</span><span className={`d num ${t}`}>{d}</span></div>
        ))}
      </div>
      <div className="ds-grid" style={{ gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)" }}>
        <div className="ds-card">
          <div className="ds-row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
            <div><h3>Sprint 14 burndown</h3><p className="t-caption">Points remaining, 1 to 14 Dec</p></div>
            <div className="legend"><span><i style={{ background: "var(--accent)" }} />Actual</span><span><i style={{ background: "var(--n-300)" }} />Ideal</span></div>
          </div>
          <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Burndown on day 10: 11 points remaining, 7 below the ideal line of 18" style={{ width: "100%" }}>
            <defs><linearGradient id="bd" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".16" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
            {[0, 11, 22, 33, 44].map((v) => <g key={v}><line className="grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text x={L - 10} y={y(v) + 4} textAnchor="end" className="mono">{v}</text></g>)}
            {[0, 3, 6, 9, 13].map((d) => <text key={d} x={x(d)} y={H - 8} textAnchor="middle" className="mono">{d + 1} Dec</text>)}
            <line className="today" x1={x(9)} x2={x(9)} y1={T} y2={H - B} />
            <polyline className="ideal" points={`${x(0)},${y(40)} ${x(13)},${y(0)}`} />
            <path d={`${path} L${lx},${y(0)} L${x(0)},${y(0)} Z`} fill="url(#bd)" />
            <path className="actual" d={path} />
            <circle cx={lx} cy={ly} r="5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2.5" />
            <circle cx={x(9)} cy={y(idealToday)} r="3.5" fill="var(--surface)" stroke="var(--n-300)" strokeWidth="1.5" />
            <text x={lx + 10} y={ly - 10} className="note">11 left</text>
            <text x={x(9) - 8} y={T + 12} textAnchor="end" className="mono">Today</text>
          </svg>
        </div>
        <div className="ds-card">
          <h3>Open points by person</h3><p className="t-caption" style={{ marginBottom: 16 }}>Sprint 14, 24 points open</p>
          <div style={{ display: "grid", gap: 16 }}>
            {work.map(([n, v]) => (
              <div key={n}><div className="ds-row" style={{ justifyContent: "space-between", marginBottom: 8 }}><span className="t-small">{n}</span><span className="t-small num muted">{v}</span></div><div className="progress"><i style={{ width: `${(v / 9) * 100}%`, background: n === "Bea Lopez" ? "var(--accent)" : "var(--n-300)" }} /></div></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Patterns() {
  return (
    <Sec id="patterns" title="Screens" intro="The task list, board, task page, chat and report built from the components above. Compact keeps its purple sidebar in both themes.">
      <div className="ds-sub">App shell and task list</div>
      <Shell />
      <div className="ds-sub">Board</div>
      <BoardPattern />
      <div className="ds-sub">Task detail</div>
      <Detail />
      <div className="ds-sub">Chat</div>
      <ChatPattern />
      <div className="ds-sub">Reports</div>
      <Charts />
    </Sec>
  );
}
