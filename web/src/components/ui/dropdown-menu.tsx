"use client";

import * as React from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";
import { floating } from "@/components/ui/styles";

/** An actions menu. Arrow keys, type-ahead, Escape and focus return come from Radix. */
export const DropdownMenu = Menu.Root;
export const DropdownMenuTrigger = Menu.Trigger;

export function DropdownMenuContent({ className, sideOffset = 6, align = "end", ...props }: React.ComponentProps<typeof Menu.Content>) {
  return (
    <Menu.Portal>
      <Menu.Content sideOffset={sideOffset} align={align} className={cn(floating, "z-50 min-w-48 p-1.5", className)} {...props} />
    </Menu.Portal>
  );
}

export function DropdownMenuItem({
  className, icon, shortcut, danger, children, asChild, ...props
}: React.ComponentProps<typeof Menu.Item> & { icon?: React.ReactNode; shortcut?: string; danger?: boolean }) {
  const classes = cn("flex h-8 cursor-pointer select-none items-center gap-2.5 rounded-md px-2 text-small outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-45 data-[highlighted]:bg-surface-hover [&_svg]:size-4 [&_svg]:shrink-0",
    danger ? "text-danger-text [&_svg]:text-danger-text" : "text-foreground [&_svg]:text-text-subtle", className);
  const shortcutEl = shortcut ? <Kbd className="ml-auto">{shortcut}</Kbd> : null;
  if (asChild && React.isValidElement<{ children?: React.ReactNode }>(children)) {
    // A link (or any element) as the item: put the icon and shortcut inside it so the whole row is the target.
    return <Menu.Item asChild className={classes} {...props}>{React.cloneElement(children, undefined, icon, children.props.children, shortcutEl)}</Menu.Item>;
  }
  return <Menu.Item className={classes} {...props}>{icon}{children}{shortcutEl}</Menu.Item>;
}

export function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof Menu.Separator>) {
  return <Menu.Separator className={cn("-mx-1.5 my-1.5 h-px bg-border", className)} {...props} />;
}

export function DropdownMenuLabel({ className, ...props }: React.ComponentProps<typeof Menu.Label>) {
  return <Menu.Label className={cn("px-2 py-1 text-xs text-text-subtle", className)} {...props} />;
}
