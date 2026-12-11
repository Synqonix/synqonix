"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";
import { focusRing } from "@/components/ui/styles";

/** An on/off setting. Pass an accessible name with `aria-label` or label it with a `<label htmlFor>`. */
export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(`inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full bg-control p-0.5 transition-colors data-[state=checked]:bg-primary disabled:cursor-not-allowed disabled:opacity-45 ${focusRing}`, className)}
      {...props}
    >
      <SwitchPrimitive.Thumb style={{ background: "#fff" }} className="block size-4 rounded-full shadow-card transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:!bg-primary-foreground" />
    </SwitchPrimitive.Root>
  );
}
