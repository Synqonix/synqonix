import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { fieldBase } from "@/components/ui/styles";

export function Input({ className, ref, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> }) {
  return <input ref={ref} className={cn(fieldBase, "h-9 px-3", className)} {...props} />;
}

export function Textarea({ className, ref, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: React.Ref<HTMLTextAreaElement> }) {
  return <textarea ref={ref} className={cn(fieldBase, "min-h-24 px-3 py-2", className)} {...props} />;
}

export { Select } from "@/components/ui/select";

/** A labelled field. Pass `error` to show a message under the control and mark it invalid for assistive technology. */
export function Field({
  label, htmlFor, children, hint, error,
}: { label: string; htmlFor: string; children: React.ReactNode; hint?: string; error?: string }) {
  const describedBy = error ? `${htmlFor}-error` : hint ? `${htmlFor}-hint` : undefined;
  const child = React.isValidElement<Record<string, unknown>>(children) && (describedBy || error)
    ? React.cloneElement(children, { "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })
    : children;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">{label}</label>
      {child}
      {error ? (
        <p id={`${htmlFor}-error`} className="flex items-center gap-1.5 text-xs text-danger-text"><CircleAlert className="size-3.5" aria-hidden />{error}</p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-text-subtle">{hint}</p>
      ) : null}
    </div>
  );
}

const alertVariants = cva("flex gap-3 rounded-lg border px-4 py-3 text-sm [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0", {
  variants: {
    variant: {
      error: "border-danger-line bg-danger-soft text-danger-text",
      success: "border-border bg-surface text-foreground [&_svg]:text-success",
      warning: "border-border bg-surface text-foreground [&_svg]:text-warning",
      info: "border-border bg-surface text-foreground [&_svg]:text-info",
    },
  },
  defaultVariants: { variant: "error" },
});
const ALERT_ICON = { error: CircleAlert, success: CircleCheck, warning: TriangleAlert, info: Info } as const;

/** A callout. Only errors are tinted; the other variants stay neutral and let the icon carry the colour. */
export function Alert({ variant = "error", title, children, className }: { title?: string; children: React.ReactNode; className?: string } & VariantProps<typeof alertVariants>) {
  const v = variant ?? "error";
  const Icon = ALERT_ICON[v];
  return (
    <div role={v === "error" ? "alert" : "status"} className={cn(alertVariants({ variant: v }), className)}>
      <Icon aria-hidden />
      <div className="min-w-0">{title ? <p className="font-medium">{title}</p> : null}<div className={title ? "text-muted-foreground" : undefined}>{children}</div></div>
    </div>
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-lg border border-border bg-surface p-5", className)} {...props} />;
}

const badgeVariants = cva("inline-flex h-5 items-center gap-2 whitespace-nowrap text-xs font-normal", {
  variants: {
    tone: {
      /** A quiet chip: labels, counts, small facts. */
      neutral: "rounded-sm border border-border bg-surface-sunken px-2 text-muted-foreground",
      accent: "rounded-sm bg-accent-soft px-2 font-medium text-primary-text",
      danger: "rounded-sm bg-danger-soft px-2 font-medium text-danger-text",
      /** A mono tag, for keys and versions. */
      mono: "rounded-sm border border-border px-2 font-mono text-text-subtle",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
