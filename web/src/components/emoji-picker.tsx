"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Search } from "lucide-react";
import { EMOJI_GROUPS, searchEmoji } from "@/lib/emoji";
import { floating } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

/** An emoji button that opens a searchable grid. Emoji are inserted as plain characters. */
export function EmojiPicker({ onPick, trigger, side = "top" }: { onPick: (emoji: string) => void; trigger: React.ReactNode; side?: "top" | "bottom" }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const results = searchEmoji(q);
  const groups = q.trim() ? [["Results", results] as const] : EMOJI_GROUPS.map((g) => [g, results.filter((x) => x.g === g)] as const);

  return (
    <Popover.Root open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ(""); }}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side={side} align="start" sideOffset={6} className={cn(floating, "z-50 w-80 p-0")} onCloseAutoFocus={(e) => e.preventDefault()}>
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 shrink-0 text-text-subtle" aria-hidden />
            <input autoFocus aria-label="Search emoji" placeholder="Search emoji" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 w-full bg-transparent text-small outline-none placeholder:text-text-subtle" />
          </div>
          <div className="max-h-64 overflow-y-auto p-2">
            {results.length === 0 && <p className="px-2 py-6 text-center text-small text-text-subtle">No emoji found</p>}
            {groups.map(([name, items]) => items.length > 0 && (
              <section key={name} aria-label={name} className="mb-2 last:mb-0">
                <h3 className="px-1 pb-1 text-xs font-medium text-text-subtle">{name}</h3>
                <div className="grid grid-cols-8 gap-0.5">
                  {items.map((x) => (
                    <button key={x.e + x.k} type="button" title={x.k.split(" ")[0]} aria-label={x.k.split(" ").slice(0, 2).join(" ")}
                      onClick={() => { onPick(x.e); setOpen(false); setQ(""); }}
                      className="grid size-8 place-items-center rounded-md text-lg transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus">{x.e}</button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
