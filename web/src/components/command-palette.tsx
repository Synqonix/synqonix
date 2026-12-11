"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { Kbd } from "@/components/ui/kbd";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api/client";
import { commandEntries, moveSelection, resultEntries, type PaletteEntry } from "@/lib/command-palette";

/**
 * ⌘K / Ctrl+K: jump anywhere in the workspace or search it. Search understands filters such as
 * `assignee:me status:open label:bug`. Results come from the same permission-aware API as everything else.
 */
export function CommandPalette({ workspaceId, onCreateTask }: { workspaceId: string; onCreateTask(): void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PaletteEntry[]>([]);
  const [selected, setSelected] = useState(0);
  const [searching, setSearching] = useState(false);
  const latest = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const close = () => { setOpen(false); setQuery(""); setResults([]); setSelected(0); };

  // Debounced search; answers that arrive out of order are dropped.
  useEffect(() => {
    const q = query.trim();
    const id = ++latest.current;
    if (!open || q.length === 0) return;
    const timer = setTimeout(() => {
      setSearching(true);
      void api.GET("/api/v1/workspaces/{workspaceId}/search", { params: { path: { workspaceId }, query: { q, limit: 5 } } }).then(({ data }) => {
        if (id !== latest.current) return;
        setSearching(false);
        setResults(data ? resultEntries(workspaceId, data) : []);
        setSelected(0);
      });
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open, workspaceId]);

  const entries = useMemo(() => [...commandEntries(workspaceId, query), ...(query.trim() ? results : [])], [workspaceId, query, results]);

  function run(entry: PaletteEntry | undefined) {
    if (!entry) return;
    close();
    if (entry.action === "create-task") onCreateTask();
    else if (entry.href) router.push(entry.href);
  }

  if (!open) return null;
  let lastGroup = "";
  return (
    <Dialog.Root open onOpenChange={(o) => !o && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[14vh]" onMouseDown={(e) => e.target === e.currentTarget && close()}>
          <Dialog.Content aria-label="Command palette" aria-describedby={undefined} className="w-full max-w-xl overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-overlay focus:outline-none">
            <Dialog.Title className="sr-only">Command palette</Dialog.Title>
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="size-4 shrink-0 text-text-subtle" aria-hidden />
              <input
                autoFocus
                role="combobox"
                aria-expanded
                aria-controls="palette-list"
                aria-activedescendant={entries[selected] ? `palette-${entries[selected].id}` : undefined}
                aria-label="Search or run a command"
                placeholder="Search tasks, chat and people, or run a command"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setSelected(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setSelected((s) => moveSelection(s, e.key === "ArrowDown" ? 1 : -1, entries.length)); }
                  else if (e.key === "Enter") { e.preventDefault(); run(entries[selected]); }
                  else if (e.key === "Escape") close();
                }}
                className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-text-subtle"
              />
            </div>
            <ul id="palette-list" role="listbox" className="max-h-96 overflow-y-auto p-2">
              {entries.map((e, i) => {
                const header = e.group !== lastGroup;
                lastGroup = e.group;
                return (
                  <li key={e.id} role="presentation">
                    {header && <div className="px-2 pb-1 pt-3 text-xs font-medium text-text-subtle first:pt-1">{e.group}</div>}
                    <div
                      id={`palette-${e.id}`}
                      role="option"
                      aria-selected={i === selected}
                      className={`flex h-9 cursor-pointer items-center justify-between gap-3 rounded-md px-2 text-small ${i === selected ? "bg-selected text-foreground" : ""}`}
                      onMouseEnter={() => setSelected(i)}
                      onMouseDown={(ev) => { ev.preventDefault(); run(e); }}
                    >
                      <span className="truncate">{e.label}</span>
                      {e.hint && <span className="shrink-0 truncate font-mono text-xs text-text-subtle">{e.hint}</span>}
                    </div>
                  </li>
                );
              })}
              {entries.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted-foreground">{searching ? "Searching…" : "Nothing found"}</li>}
            </ul>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border bg-surface-sunken px-4 py-2 text-xs text-text-subtle">
              <span className="flex items-center gap-1.5"><Kbd>↑</Kbd><Kbd>↓</Kbd> move</span>
              <span className="flex items-center gap-1.5"><Kbd>↵</Kbd> open</span>
              <span className="flex items-center gap-1.5"><Kbd>Esc</Kbd> close</span>
              <span className="ml-auto font-mono">assignee:me  status:open  label:bug  is:overdue</span>
            </div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
