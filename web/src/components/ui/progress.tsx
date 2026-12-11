import { cn } from "@/lib/utils";

/** A bar showing how far along something is. `tone="success"` for completed work. */
export function Progress({ value, max = 100, label, tone = "accent", className }: { value: number; max?: number; label: string; tone?: "accent" | "success" | "muted"; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)} className={cn("h-1.5 overflow-hidden rounded-full border border-border bg-surface-sunken", className)}>
      <div className={cn("h-full rounded-full", tone === "accent" ? "bg-primary" : tone === "success" ? "bg-success" : "bg-control")} style={{ width: `${pct}%` }} />
    </div>
  );
}
