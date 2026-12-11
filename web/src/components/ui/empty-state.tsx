import { cn } from "@/lib/utils";

/** Shown where a list has nothing yet. Say what belongs here and offer the next step. */
export function EmptyState({ icon, title, children, action, className }: { icon?: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid justify-items-center gap-2 px-6 py-10 text-center", className)}>
      {icon ? <span className="mb-1 grid size-11 place-items-center rounded-lg bg-accent-soft text-primary-text [&_svg]:size-5">{icon}</span> : null}
      <h3 className="text-base font-medium">{title}</h3>
      {children ? <p className="max-w-[36ch] text-sm text-muted-foreground">{children}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
