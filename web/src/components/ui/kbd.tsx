import { cn } from "@/lib/utils";

/** A keycap, for shortcuts: `<Kbd>⌘</Kbd><Kbd>K</Kbd>`. */
export function Kbd({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return <kbd className={cn("inline-grid h-5 min-w-5 place-items-center rounded-sm border border-b-2 border-border-strong bg-surface px-1 font-sans text-micro font-medium text-muted-foreground", className)} {...props} />;
}
