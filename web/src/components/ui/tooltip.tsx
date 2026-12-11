"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Kbd } from "@/components/ui/kbd";

/** A short label for an icon-only control or a shortcut. Appears on hover and keyboard focus; never put essential information only here. */
export function Tooltip({ content, shortcut, children, side = "top" }: { content: string; shortcut?: string; children: React.ReactNode; side?: "top" | "right" | "bottom" | "left" }) {
  return (
    <TooltipPrimitive.Provider delayDuration={300} skipDelayDuration={150}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content side={side} sideOffset={6} className="z-[60] inline-flex items-center gap-2 rounded-md bg-foreground px-2.5 py-1.5 text-xs leading-4 text-background shadow-menu">
            {content}{shortcut ? <Kbd className="border-background/30 bg-transparent text-background">{shortcut}</Kbd> : null}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
