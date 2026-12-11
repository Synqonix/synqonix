import * as React from "react";
import { cn } from "@/lib/utils";
import { focusRing } from "@/components/ui/styles";

type NativeProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">;

const box =
  `peer size-4 shrink-0 cursor-pointer appearance-none border-[1.5px] border-control bg-surface transition-colors checked:border-primary checked:bg-primary disabled:cursor-not-allowed disabled:opacity-45 ${focusRing}`;

/** A checkbox with an optional label. Native input underneath, so forms, labels and keyboard work as expected. */
export function Checkbox({ label, className, id, ...props }: NativeProps & { label?: React.ReactNode }) {
  const auto = React.useId();
  const inputId = id ?? auto;
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm", className)}>
      <span className="relative inline-flex">
        <input id={inputId} type="checkbox" className={cn(box, "rounded-sm")} {...props} />
        <svg viewBox="0 0 16 16" aria-hidden className="pointer-events-none absolute inset-0 size-4 text-primary-foreground opacity-0 peer-checked:opacity-100"><path d="M4 8.5l2.5 2.5L12 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      {label ? <label htmlFor={inputId} className="cursor-pointer select-none">{label}</label> : null}
    </span>
  );
}

export function Radio({ label, className, id, ...props }: NativeProps & { label?: React.ReactNode }) {
  const auto = React.useId();
  const inputId = id ?? auto;
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm", className)}>
      <span className="relative inline-flex">
        <input id={inputId} type="radio" className={cn(box, "rounded-full")} {...props} />
        <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-foreground opacity-0 peer-checked:opacity-100" />
      </span>
      {label ? <label htmlFor={inputId} className="cursor-pointer select-none">{label}</label> : null}
    </span>
  );
}
