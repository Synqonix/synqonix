"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { splitBlock } from "@tiptap/pm/commands";
import { TextSelection } from "@tiptap/pm/state";
import { Markdown } from "@tiptap/markdown";
import { Placeholder } from "@tiptap/extensions";
import {
  AtSign, Bold, ChevronDown, Code, Italic, Link2, List, ListOrdered, Paperclip, Pilcrow, Plus, Quote, SendHorizontal, Smile, Strikethrough, SquareCode,
} from "lucide-react";
import { Button, Spinner } from "@/components/ui/button";
import { promptDialog } from "@/components/ui/dialogs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { EmojiPicker } from "@/components/emoji-picker";
import { mentionQuery } from "@/lib/chat";
import { cn } from "@/lib/utils";

interface Props {
  /** Markdown, the same format messages and comments are stored in. */
  value: string;
  onChange(markdown: string): void;
  /** People, and teams (`team: true`, with the team id in `userId`), that `@` can point at. */
  people?: { userId: string; name: string; team?: boolean }[];
  placeholder?: string;
  rows?: number;
  /** Ctrl/Cmd+Enter (and plain Enter when `enterToSend`). */
  onSubmit?(): void;
  /** Chat style: Enter sends, Shift+Enter adds a line. Inside lists and code blocks Enter keeps its normal meaning. */
  enterToSend?: boolean;
  id?: string;
  send?: { label: string; disabled?: boolean; onClick(): void };
  /** Adds a + menu with "Upload a file". */
  onAttach?(): void;
  attachBusy?: boolean;
  /** Called while the user is typing (for typing indicators). */
  onTyping?(): void;
}

// The formatting toolbar can be hidden with "Aa"; the choice is remembered.
const TOOLBAR_KEY = "synqonix.editor.toolbar";
const toolbarListeners = new Set<() => void>();
const toolbarStore = {
  subscribe(cb: () => void) { toolbarListeners.add(cb); window.addEventListener("storage", cb); return () => { toolbarListeners.delete(cb); window.removeEventListener("storage", cb); }; },
  get() { try { return localStorage.getItem(TOOLBAR_KEY) !== "off"; } catch { return true; } },
  set(on: boolean) { try { localStorage.setItem(TOOLBAR_KEY, on ? "on" : "off"); } catch { /* ignore */ } toolbarListeners.forEach((l) => l()); },
};

type Item = { key: string; label: string; hint?: string; pick(): void };

const SLASH = [
  { key: "h1", label: "Heading 1", hint: "/h1" }, { key: "h2", label: "Heading 2", hint: "/h2" }, { key: "h3", label: "Heading 3", hint: "/h3" },
  { key: "ul", label: "Bulleted list", hint: "/list" }, { key: "ol", label: "Numbered list", hint: "/numbered" },
  { key: "quote", label: "Quote", hint: "/quote" }, { key: "code", label: "Code block", hint: "/code" },
] as const;

/**
 * The text box for chat messages and task comments. Formatting shows while you type (bold, italic, code,
 * lists, quotes, links, mentions as chips); what is saved stays plain Markdown, mentions as `[@Name](mention:<userId>)`.
 */
export function RichEditor({ value, onChange, people = [], placeholder, rows = 3, onSubmit, enterToSend, id, send, onAttach, attachBusy, onTyping }: Props) {
  const [pick, setPick] = useState(0);
  const [dismissed, setDismissed] = useState<number | null>(null);
  const [trigger, setTrigger] = useState<{ kind: "mention" | "slash"; start: number; query: string } | null>(null);
  const showToolbar = useSyncExternalStore(toolbarStore.subscribe, toolbarStore.get, () => true);
  const last = useRef(value);
  const live = useRef({ onSubmit, enterToSend, onTyping, items: [] as Item[], pick: 0, trigger: null as typeof trigger });

  const items: Item[] = !trigger || dismissed === trigger.start ? [] : trigger.kind === "mention"
    ? people.filter((m) => m.name.toLowerCase().includes(trigger.query)).slice(0, 5).map((m) => ({ key: m.userId, label: m.name, hint: m.team ? "team" : undefined, pick: () => insertMention(m) }))
    : SLASH.filter((s) => s.label.toLowerCase().includes(trigger.query) || s.hint.includes(trigger.query)).map((s) => ({ key: s.key, label: s.label, hint: s.hint, pick: () => runSlash(s.key) }));

  // Key handlers live inside the editor, so they read the latest values through a ref.
  useEffect(() => { live.current = { onSubmit, enterToSend, onTyping, items, pick, trigger }; });

  const editor = useEditor({
    immediatelyRender: false,
    // TipTap would inject a <style> tag at runtime, which our CSP blocks; the few rules it needs are in globals.css (.rte).
    injectCSS: false,
    extensions: [
      StarterKit.configure({
        horizontalRule: false, underline: false, heading: { levels: [1, 2, 3] },
        // Mentions are links to `mention:<id>`, so they survive the Markdown round trip.
        link: { openOnClick: false, autolink: false, protocols: ["mention", "team"], isAllowedUri: (url, ctx) => url.startsWith("mention:") || url.startsWith("team:") || ctx.defaultValidate(url) },
      }),
      Markdown,
      Placeholder.configure({ placeholder: placeholder ?? "Write something" }),
    ],
    content: value,
    contentType: "markdown",
    editorProps: {
      attributes: {
        ...(id ? { id } : {}), role: "textbox", "aria-multiline": "true", "aria-label": placeholder ?? "Editor",
        class: `rte max-h-56 overflow-y-auto px-3 pb-1 pt-2.5 outline-none ${rows <= 1 ? "min-h-10" : rows <= 2 ? "min-h-14" : rows <= 4 ? "min-h-20" : "min-h-36"}`,
      },
      handleKeyDown: (view, e) => {
        const l = live.current;
        if (l.items.length > 0) {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setPick((p) => (p + (e.key === "ArrowDown" ? 1 : l.items.length - 1)) % l.items.length); return true; }
          if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); (l.items[l.pick] ?? l.items[0]).pick(); return true; }
          if (e.key === "Escape") { e.preventDefault(); setDismissed(l.trigger?.start ?? null); return true; }
        }
        if (e.key === "Enter" && !e.isComposing) {
          if ((e.metaKey || e.ctrlKey) && l.onSubmit) { e.preventDefault(); l.onSubmit(); return true; }
          if (l.enterToSend && !e.metaKey && !e.ctrlKey) {
            const { $from } = view.state.selection;
            for (let d = $from.depth; d > 0; d--) if (["listItem", "codeBlock"].includes($from.node(d).type.name)) return false;
            // Enter sends; Shift+Enter starts a new paragraph, so "- " and "1. " at its start still make lists.
            if (e.shiftKey) { e.preventDefault(); splitBlock(view.state, view.dispatch); return true; }
            if (l.onSubmit) { e.preventDefault(); l.onSubmit(); return true; }
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      const md = ed.getMarkdown(); last.current = md; onChange(md);
      if (md.trim()) live.current.onTyping?.();
      track(ed);
    },
    onSelectionUpdate: ({ editor: ed }) => track(ed),
  });

  /** Is the caret right after `@name`, or after a `/command` alone in its line? */
  function track(ed: NonNullable<typeof editor>) {
    const { $from, empty } = ed.state.selection;
    if (!empty || !$from.parent.isTextblock || ed.isActive("code") || ed.isActive("codeBlock")) return setTrigger(null);
    const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "￼");
    const slash = /^\/([a-z0-9]{0,12})$/i.exec(before);
    if (slash && $from.parent.content.size === before.length) { setTrigger({ kind: "slash", start: $from.pos - before.length, query: slash[1].toLowerCase() }); setPick(0); return; }
    const m = mentionQuery(before, before.length);
    if (!m) return setTrigger(null);
    setTrigger({ kind: "mention", start: $from.pos - (before.length - m.start), query: m.query });
    setPick(0);
  }

  // Take in outside changes (the draft being cleared after sending) without echoing them back.
  useEffect(() => {
    if (!editor || value === last.current) return;
    last.current = value;
    editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
  }, [value, editor]);

  function insertMention(m: { userId: string; name: string; team?: boolean }) {
    const t = live.current.trigger;
    if (!editor || !t) return;
    const { state, view } = editor;
    const text = `@${m.name}`;
    // Straight ProseMirror: the content helpers trim the trailing space we need after the mention.
    const link = state.schema.marks.link.create({ href: `${m.team ? "team" : "mention"}:${m.userId}` });
    const tr = state.tr.replaceWith(t.start, state.selection.from, [state.schema.text(text, [link]), state.schema.text(" ")]);
    tr.setSelection(TextSelection.create(tr.doc, t.start + text.length + 1));
    view.dispatch(tr);
    view.focus();
    setTrigger(null);
  }

  function runSlash(key: (typeof SLASH)[number]["key"]) {
    const t = live.current.trigger;
    if (!editor || !t) return;
    const chain = editor.chain().focus().deleteRange({ from: t.start, to: editor.state.selection.from });
    if (key === "h1" || key === "h2" || key === "h3") chain.setHeading({ level: Number(key[1]) as 1 | 2 | 3 }).run();
    else if (key === "ul") chain.toggleBulletList().run();
    else if (key === "ol") chain.toggleOrderedList().run();
    else if (key === "quote") chain.toggleBlockquote().run();
    else chain.toggleCodeBlock().run();
    setTrigger(null);
  }

  async function addLink() {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const raw = await promptDialog({ title: prev && !prev.startsWith("mention:") && !prev.startsWith("team:") ? "Edit link" : "Add link", label: "URL", placeholder: "https://example.com", defaultValue: prev && !prev.startsWith("mention:") ? prev : "", confirmLabel: "Save link" });
    if (!raw) { editor.commands.focus(); return; }
    const href = /^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith("/") ? raw : `https://${raw}`;
    if (href.startsWith("mention:") || href.startsWith("team:")) return;
    if (editor.state.selection.empty && !prev) editor.chain().focus().insertContent({ type: "text", text: raw, marks: [{ type: "link", attrs: { href } }] }).insertContent(" ").run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
  }

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: !!e?.isActive("bold"), italic: !!e?.isActive("italic"), strike: !!e?.isActive("strike"), code: !!e?.isActive("code"), block: !!e?.isActive("codeBlock"),
      ul: !!e?.isActive("bulletList"), ol: !!e?.isActive("orderedList"), quote: !!e?.isActive("blockquote"), link: !!e?.isActive("link") && !String(e?.getAttributes("link").href ?? "").startsWith("mention:"),
      heading: ([1, 2, 3] as const).find((n) => e?.isActive("heading", { level: n })) ?? 0,
    }),
  });

  const tool = (on?: boolean) => cn("inline-flex size-7 items-center justify-center rounded-md transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-focus [&_svg]:size-4", on ? "bg-selected text-primary-text" : "text-text-subtle");
  // mouse down (not click) keeps the editor's selection while a toolbar button acts on it
  const run = (fn: () => void) => (e: React.MouseEvent) => { e.preventDefault(); fn(); };
  const chain = () => editor?.chain().focus();
  const sep = <span aria-hidden className="mx-1 h-4 w-px bg-border" />;
  const btn = (label: string, on: boolean | undefined, act: () => void, icon: React.ReactNode) => (
    <button type="button" className={tool(on)} onMouseDown={run(act)} title={label} aria-label={label} aria-pressed={on}>{icon}</button>
  );

  return (
    <div className="relative">
      {items.length > 0 && (
        <ul role="listbox" aria-label={trigger?.kind === "slash" ? "Commands" : "Mention suggestions"} className="absolute bottom-full left-0 z-20 mb-2 w-60 rounded-lg border border-border bg-surface p-1 shadow-menu">
          {items.map((m, i) => (
            <li key={m.key} role="option" aria-selected={i === pick}>
              <button type="button" className={`flex h-8 w-full items-center justify-between rounded-md px-2 text-left text-small hover:bg-surface-hover ${i === pick ? "bg-surface-hover" : ""}`}
                onMouseDown={(e) => { e.preventDefault(); m.pick(); }}>
                {m.label}{m.hint && <span className="font-mono text-xs text-text-subtle">{m.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="overflow-hidden rounded-lg border border-border-strong bg-surface transition-colors focus-within:border-focus focus-within:ring-[3px] focus-within:ring-focus/25">
        {showToolbar && (
          <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 border-b border-border px-2 py-1.5">
            {btn("Bold", state?.bold, () => chain()?.toggleBold().run(), <Bold />)}
            {btn("Italic", state?.italic, () => chain()?.toggleItalic().run(), <Italic />)}
            {btn("Strikethrough", state?.strike, () => chain()?.toggleStrike().run(), <Strikethrough />)}
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(tool(state ? state.heading > 0 : false), "w-auto gap-0.5 px-1")} title="Text style" aria-label="Text style"><Pilcrow /><ChevronDown className="!size-3" /></DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-44" onCloseAutoFocus={(e) => { e.preventDefault(); editor?.commands.focus(); }}>
                <DropdownMenuItem onSelect={() => chain()?.setParagraph().run()}>Normal text</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => chain()?.setHeading({ level: 1 }).run()}>Heading 1</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => chain()?.setHeading({ level: 2 }).run()}>Heading 2</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => chain()?.setHeading({ level: 3 }).run()}>Heading 3</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {sep}
            {btn("Link", state?.link, () => void addLink(), <Link2 />)}
            {sep}
            {btn("Numbered list", state?.ol, () => chain()?.toggleOrderedList().run(), <ListOrdered />)}
            {btn("Bulleted list", state?.ul, () => chain()?.toggleBulletList().run(), <List />)}
            {sep}
            {btn("Quote", state?.quote, () => chain()?.toggleBlockquote().run(), <Quote />)}
            {btn("Code", state?.code, () => chain()?.toggleCode().run(), <Code />)}
            {btn("Code block", state?.block, () => chain()?.toggleCodeBlock().run(), <SquareCode />)}
          </div>
        )}
        <EditorContent editor={editor} />
        <div className="flex items-center justify-between gap-2 px-2 pb-2 pt-1">
          <div className="flex items-center gap-0.5">
            {onAttach && (
              <DropdownMenu>
                <DropdownMenuTrigger className={tool()} title="Add" aria-label="Add">{attachBusy ? <Spinner /> : <Plus />}</DropdownMenuTrigger>
                <DropdownMenuContent align="start" side="top" className="w-48" onCloseAutoFocus={(e) => { e.preventDefault(); editor?.commands.focus(); }}>
                  <DropdownMenuItem icon={<Paperclip />} onSelect={onAttach}>Upload a file</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <button type="button" className={cn(tool(showToolbar), "w-auto px-1.5 text-small font-medium")} title={showToolbar ? "Hide formatting" : "Show formatting"} aria-label="Formatting toolbar" aria-pressed={showToolbar} onMouseDown={run(() => toolbarStore.set(!showToolbar))}>Aa</button>
            <EmojiPicker onPick={(emoji) => chain()?.insertContent(emoji).run()} trigger={<button type="button" className={tool()} title="Emoji" aria-label="Emoji"><Smile /></button>} />
            {people.length > 0 && <button type="button" className={tool()} onMouseDown={run(() => chain()?.insertContent("@").run())} title="Mention a teammate" aria-label="Mention a teammate"><AtSign /></button>}
          </div>
          {send && (
            <span className="flex items-center gap-3">
              {onSubmit && <span className="hidden text-xs text-text-subtle sm:inline">{enterToSend ? <><Kbd>Enter</Kbd> to send</> : <><Kbd>Ctrl</Kbd> <Kbd>Enter</Kbd></>}</span>}
              <Button type="button" size="sm" disabled={send.disabled} onClick={send.onClick}>{send.label} <SendHorizontal aria-hidden /></Button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
