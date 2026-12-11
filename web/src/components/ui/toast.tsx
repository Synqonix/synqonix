"use client";

import { useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastTone = "success" | "error" | "info";
export interface ToastItem { id: number; tone: ToastTone; title: string; description?: string }

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Shows a message for a few seconds. Errors stay until dismissed. Mount <Toaster /> once near the root. */
export function toast(title: string, opts: { tone?: ToastTone; description?: string; duration?: number } = {}): number {
  const item: ToastItem = { id: nextId++, tone: opts.tone ?? "info", title, description: opts.description };
  items = [...items, item].slice(-4);
  emit();
  const ms = opts.duration ?? (item.tone === "error" ? 0 : 5000);
  if (ms > 0) setTimeout(() => dismissToast(item.id), ms);
  return item.id;
}

export function dismissToast(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

/** For tests. */
export function clearToasts() { items = []; emit(); }

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const ICON = { success: CircleCheck, error: CircleAlert, info: Info } as const;
const ICON_COLOR = { success: "text-success", error: "text-danger", info: "text-info" } as const;

export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => items, () => items);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
      {list.map((t) => {
        const Icon = ICON[t.tone];
        return (
          <div key={t.id} role={t.tone === "error" ? "alert" : "status"} className="pointer-events-auto flex items-start gap-3 rounded-lg border border-border bg-surface p-3 shadow-overlay">
            <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", ICON_COLOR[t.tone])} />
            <div className="min-w-0 flex-1 text-sm"><p className="font-medium">{t.title}</p>{t.description ? <p className="text-muted-foreground">{t.description}</p> : null}</div>
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="-m-1 rounded-md p-1 text-text-subtle hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-focus"><X className="size-4" aria-hidden /></button>
          </div>
        );
      })}
    </div>
  );
}
