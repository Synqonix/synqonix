"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Markdown } from "@/components/markdown";
import { AtSign, Bold, Code, Eye, Pencil, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Textarea } from "@/components/ui/form";
import { mentionMarkdown, teamMentionMarkdown } from "@/lib/tasks";
import { mentionQuery } from "@/lib/chat";

interface Props {
  value: string;
  onChange(value: string): void;
  /** People that can be @mentioned. */
  people?: { userId: string; name: string; team?: boolean }[];
  placeholder?: string;
  rows?: number;
  /** Called on Ctrl/Cmd+Enter. */
  onSubmit?(): void;
  id?: string;
  /** A send button inside the box (comments, messages). Without it the caller supplies its own buttons. */
  send?: { label: string; disabled?: boolean; onClick(): void };
}

/** Markdown textarea with a preview tab, a code-block shortcut and an @mention picker. */
export function MarkdownEditor({ value, onChange, people = [], placeholder, rows = 6, onSubmit, id, send }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  const [caret, setCaret] = useState(0);
  const [pick, setPick] = useState(0);
  const pendingCaret = useRef<number | null>(null);

  // `@` followed by letters suggests people, as in chat.
  const mention = mentionQuery(value, caret);
  const suggestions = mention ? people.filter((m) => m.name.toLowerCase().includes(mention.query)).slice(0, 5) : [];

  function choose(m: { userId: string; name: string; team?: boolean }) {
    if (!mention) return;
    const link = `${m.team ? teamMentionMarkdown(m.name, m.userId) : mentionMarkdown(m.name, m.userId)} `;
    onChange(value.slice(0, mention.start) + link + value.slice(caret));
    pendingCaret.current = mention.start + link.length;
    setCaret(pendingCaret.current);
    setPick(0);
  }

  // Put the caret after an inserted mention in the same commit as the new text.
  useLayoutEffect(() => {
    const pos = pendingCaret.current;
    if (pos === null) return;
    pendingCaret.current = null;
    ref.current?.focus();
    ref.current?.setSelectionRange(pos, pos);
  }, [value]);

  function insert(text: string, selectInside = false) {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    onChange(value.slice(0, start) + text + value.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      const caret = selectInside ? start + 4 : start + text.length;
      el?.setSelectionRange(caret, caret);
    });
  }

  const tool = "inline-flex size-7 items-center justify-center rounded-md text-text-subtle transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4";

  return (
    <div className="relative">
      {suggestions.length > 0 && (
        <ul role="listbox" aria-label="Mention suggestions" className="absolute bottom-full left-0 z-20 mb-2 w-56 rounded-lg border border-border bg-surface p-1 shadow-menu">
          {suggestions.map((m, i) => (
            <li key={m.userId} role="option" aria-selected={i === pick}>
              <button type="button" className={`h-8 w-full rounded-md px-2 text-left text-small hover:bg-surface-hover ${i === pick ? "bg-surface-hover" : ""}`}
                onMouseDown={(e) => { e.preventDefault(); choose(m); }}>{m.name}{m.team && <span className="ml-1.5 text-xs text-text-subtle">team</span>}</button>
            </li>
          ))}
        </ul>
      )}
      <div className="overflow-hidden rounded-lg border border-border-strong bg-surface transition-colors focus-within:border-focus focus-within:ring-[3px] focus-within:ring-focus/25">
        {preview ? (
          <div aria-label="Preview" className="min-h-20 px-3 py-2.5">{value.trim() ? <Markdown>{value}</Markdown> : <p className="text-sm text-muted-foreground">Nothing to preview</p>}</div>
        ) : <Textarea
          id={id}
          ref={ref}
          value={value}
          rows={rows}
          placeholder={placeholder ?? "Markdown supported"}
          className="min-h-0 resize-none rounded-none border-0 bg-transparent px-3 pb-1 pt-2.5 hover:border-0 focus-visible:ring-0"
          onChange={(e) => { onChange(e.target.value); setCaret(e.target.selectionStart); setPick(0); }}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
          onKeyDown={(e) => {
            if (suggestions.length > 0) {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setPick((p) => (p + (e.key === "ArrowDown" ? 1 : suggestions.length - 1)) % suggestions.length);
                return;
              }
              if (e.key === "Enter" || e.key === "Tab") {
                e.preventDefault();
                choose(suggestions[pick] ?? suggestions[0]);
                return;
              }
              if (e.key === "Escape") { e.preventDefault(); setCaret(0); return; }
            }
            if (onSubmit && e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              onSubmit();
            }
          }}
        />}
        <div className="flex items-center justify-between gap-2 px-2 pb-2 pt-1">
          <div className="flex items-center gap-0.5">
            <button type="button" className={tool} disabled={preview} onClick={() => insert("****", true)} title="Bold" aria-label="Bold"><Bold /></button>
            <button type="button" className={tool} disabled={preview} onClick={() => insert("```\n\n```", true)} title="Insert code block" aria-label="Insert code block"><Code /></button>
            {people.length > 0 && (
              <button type="button" className={tool} disabled={preview} onClick={() => insert("@")} title="Mention a teammate" aria-label="Mention a teammate"><AtSign /></button>
            )}
            <span aria-hidden className="mx-1 h-4 w-px bg-border" />
            <button type="button" className={tool} aria-pressed={preview} onClick={() => setPreview((v) => !v)} title={preview ? "Back to editing" : "Preview"} aria-label="Preview">{preview ? <Pencil /> : <Eye />}</button>
          </div>
          {send && (
            <span className="flex items-center gap-3">
              {onSubmit && <span className="hidden text-xs text-text-subtle sm:inline"><Kbd>Ctrl</Kbd> <Kbd>Enter</Kbd></span>}
              <Button type="button" size="sm" disabled={send.disabled} onClick={send.onClick}>{send.label} <SendHorizontal aria-hidden /></Button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
