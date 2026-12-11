"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

/**
 * A centred dialog. Focus is trapped inside, Escape and a click outside close it, and focus returns to
 * where it was. Rendered only while open (callers mount and unmount it), so `open` is always true here.
 */
export function Modal({
  title, onClose, children, wide, large, description,
}: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean; large?: boolean; description?: string }) {
  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <div className={`fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 ${large ? "pt-[6vh]" : "pt-[12vh]"}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <Dialog.Content
            className={`grid ${large ? "max-h-[88vh]" : "max-h-[80vh]"} w-full gap-4 overflow-y-auto rounded-xl border border-border bg-surface p-5 text-foreground shadow-overlay focus:outline-none ${large ? "max-w-2xl" : wide ? "max-w-lg" : "max-w-md"}`}
          >
            <div className="flex items-start justify-between gap-4">
              <Dialog.Title className="font-heading text-base font-medium leading-6">{title}</Dialog.Title>
              <Dialog.Close className="-m-1 rounded-md p-1 text-text-subtle transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-focus" aria-label="Close"><X className="size-4" aria-hidden /></Dialog.Close>
            </div>
            {description ? <Dialog.Description className="-mt-2 text-sm text-muted-foreground">{description}</Dialog.Description> : <Dialog.Description className="sr-only">{title}</Dialog.Description>}
            {children}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
