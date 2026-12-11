import { cn } from "@/lib/utils";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Initials on a quiet tile; `rounded="full"` for people, the default rounded square for workspaces and projects. */
export function Avatar({ name, size = 32, rounded = "lg", className, ring }: { name: string; size?: number; rounded?: "lg" | "full"; className?: string; ring?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center border border-border-strong bg-surface-hover font-medium text-muted-foreground",
        rounded === "full" ? "rounded-full" : "rounded-lg",
        ring && "ring-2 ring-background",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
    >
      {initials(name)}
    </span>
  );
}

/** A row of overlapping avatars with a "+n" for the rest. */
export function AvatarGroup({ names, max = 3, size = 24 }: { names: string[]; max?: number; size?: number }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <span className="inline-flex items-center" role="group" aria-label={names.join(", ")}>
      {shown.map((n, i) => <Avatar key={`${n}-${i}`} name={n} size={size} rounded="full" ring className={i > 0 ? "-ml-1" : undefined} />)}
      {rest > 0 ? <span aria-hidden className="-ml-1 inline-flex items-center justify-center rounded-full border border-border-strong bg-surface-sunken font-medium text-muted-foreground ring-2 ring-background" style={{ width: size, height: size, fontSize: 10 }}>+{rest}</span> : null}
    </span>
  );
}
