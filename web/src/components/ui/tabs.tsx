"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";
import { focusRing } from "@/components/ui/styles";

/** Underlined tabs for switching sections of one page. Arrow keys move between tabs. */
export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn("flex gap-5 border-b border-border", className)} {...props} />;
}

export function TabsTrigger({ className, count, children, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger> & { count?: number }) {
  return (
    <TabsPrimitive.Trigger
      className={cn(`-mb-px inline-flex items-center gap-2 rounded-sm border-b-2 border-transparent py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground ${focusRing}`, className)}
      {...props}
    >
      {children}
      {count !== undefined ? <span className="rounded-sm border border-border bg-surface-sunken px-1.5 font-mono text-micro leading-4 text-muted-foreground">{count}</span> : null}
    </TabsPrimitive.Trigger>
  );
}

export function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn(focusRing, "rounded-sm", className)} {...props} />;
}

/** A compact switch between a few views of the same data (list, board, calendar). One option is always selected. */
export function Segmented<T extends string>({
  value, onChange, options, label,
}: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: React.ReactNode }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex gap-0.5 rounded-lg border border-border bg-surface-sunken p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-small font-medium transition-colors [&_svg]:size-3.5 ${focusRing}`,
            value === o.value ? "bg-surface text-foreground shadow-card ring-1 ring-border-strong" : "text-muted-foreground hover:text-foreground")}
        >
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}
