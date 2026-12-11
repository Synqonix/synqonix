"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useState, useSyncExternalStore } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";

/**
 * Our own versions of window.confirm and window.prompt. They return promises, so call sites stay one line:
 *
 *   if (!(await confirmDialog("Delete the rule?"))) return;
 *   const name = await promptDialog({ title: "Template name", defaultValue: "Bug" });
 *
 * Mount <DialogHost /> once near the root (layout.tsx).
 */

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button for destructive actions. */
  danger?: boolean;
}
export interface PromptOptions {
  title: string;
  label?: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  maxLength?: number;
  message?: string;
}

type Request =
  | { id: number; kind: "confirm"; opts: ConfirmOptions; resolve: (v: boolean) => void }
  | { id: number; kind: "prompt"; opts: PromptOptions; resolve: (v: string | null) => void };

let queue: Request[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const snapshot = () => queue[0];

const DESTRUCTIVE = /^(delete|remove|leave|unlink|disconnect|archive)\b/i;

/** A plain sentence becomes a title (up to the first "?") and a message (the rest). */
function fromSentence(text: string): ConfirmOptions {
  const cut = text.indexOf("? ");
  const title = cut === -1 ? text : text.slice(0, cut + 1);
  const message = cut === -1 ? undefined : text.slice(cut + 2);
  const verb = DESTRUCTIVE.exec(title)?.[1];
  return { title, message, danger: Boolean(verb), confirmLabel: verb ? verb[0].toUpperCase() + verb.slice(1).toLowerCase() : "Confirm" };
}

export function confirmDialog(options: string | ConfirmOptions): Promise<boolean> {
  const opts = typeof options === "string" ? fromSentence(options) : options;
  return new Promise((resolve) => { queue = [...queue, { id: nextId++, kind: "confirm", opts, resolve }]; emit(); });
}

/** Asks first, then runs `action` only if the answer was yes. Handy in onClick handlers. */
export function onConfirm(options: string | ConfirmOptions, action: () => unknown): void {
  void confirmDialog(options).then((yes) => { if (yes) void action(); });
}

/** Resolves with the trimmed text, or null when cancelled or left empty. */
export function promptDialog(options: string | PromptOptions): Promise<string | null> {
  const opts = typeof options === "string" ? { title: options } : options;
  return new Promise((resolve) => { queue = [...queue, { id: nextId++, kind: "prompt", opts, resolve }]; emit(); });
}

function settle(req: Request, value: boolean | string | null) {
  queue = queue.filter((r) => r.id !== req.id);
  if (req.kind === "confirm") req.resolve(value === true);
  else req.resolve(typeof value === "string" && value.trim() ? value.trim() : null);
  emit();
}

/** For tests: drop everything pending. */
export function clearDialogs() { queue.forEach((r) => (r.kind === "confirm" ? r.resolve(false) : r.resolve(null))); queue = []; emit(); }

export function DialogHost() {
  const req = useSyncExternalStore(subscribe, snapshot, snapshot);
  if (!req) return null;
  return <Host key={req.id} req={req} />;
}

function Host({ req }: { req: Request }) {
  const [text, setText] = useState(req.kind === "prompt" ? req.opts.defaultValue ?? "" : "");
  const cancel = () => settle(req, req.kind === "confirm" ? false : null);
  const ok = () => settle(req, req.kind === "confirm" ? true : text);
  const danger = req.kind === "confirm" && req.opts.danger;
  const { title, message } = req.opts;

  return (
    <Dialog.Root open onOpenChange={(o) => !o && cancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-overlay" />
        <div className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-[18vh]" onMouseDown={(e) => e.target === e.currentTarget && cancel()}>
          <Dialog.Content
            role={req.kind === "confirm" ? "alertdialog" : "dialog"}
            className="grid w-full max-w-sm gap-4 rounded-xl border border-border bg-surface p-5 text-foreground shadow-overlay focus:outline-none"
            onOpenAutoFocus={(e) => { if (req.kind === "confirm") { e.preventDefault(); (e.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-confirm]")?.focus(); } }}
          >
            <form onSubmit={(e) => { e.preventDefault(); ok(); }} className="grid gap-4">
              <div className="flex items-start gap-3">
                {danger && <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-danger-soft text-danger-text"><TriangleAlert className="size-5" /></span>}
                <div className="grid gap-1">
                  <Dialog.Title className="font-heading text-base font-medium leading-6">{title}</Dialog.Title>
                  {message ? <Dialog.Description className="text-sm text-muted-foreground">{message}</Dialog.Description> : <Dialog.Description className="sr-only">{title}</Dialog.Description>}
                </div>
              </div>
              {req.kind === "prompt" && (
                <label className="grid gap-1.5 text-sm font-medium">
                  {req.opts.label ?? "Name"}
                  <Input autoFocus value={text} maxLength={req.opts.maxLength} placeholder={req.opts.placeholder} onChange={(e) => setText(e.target.value)} />
                </label>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={cancel}>{req.kind === "confirm" ? req.opts.cancelLabel ?? "Cancel" : "Cancel"}</Button>
                <Button type="submit" data-confirm variant={danger ? "danger" : "default"} disabled={req.kind === "prompt" && !text.trim()}>
                  {req.opts.confirmLabel ?? (req.kind === "prompt" ? "Save" : "Confirm")}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
