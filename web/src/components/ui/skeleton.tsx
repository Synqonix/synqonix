import { cn } from "@/lib/utils";

/** A placeholder while content loads. Pulses slowly; hidden from assistive technology. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-surface-hover motion-reduce:animate-none", className)} {...props} />;
}
