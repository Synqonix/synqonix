"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { ChevronDown } from "lucide-react";
import { PickerList, triggerClass } from "@/components/ui/select";
import { floating } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

export interface Option { id: string; label: string }

/** Pick several options from a searchable popover list. */
export function MultiSelect({ options, value, onChange, placeholder, disabled, className, "aria-label": ariaLabel, quiet, chip }: {
  options: Option[];
  value: string[];
  onChange: (ids: string[]) => void;
  placeholder: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  quiet?: boolean;
  chip?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // Show the user's choice immediately; it is dropped as soon as the `value` prop changes.
  const valueKey = value.join(",");
  const [pending, setPending] = useState<{ base: string; ids: string[] } | null>(null);
  const shown = pending && pending.base === valueKey ? pending.ids : value;
  const selected = options.filter((o) => shown.includes(o.id));
  const toggle = (id: string) => {
    const ids = shown.includes(id) ? shown.filter((v) => v !== id) : [...shown, id];
    setPending({ base: valueKey, ids });
    onChange(ids);
  };
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-label={ariaLabel} disabled={disabled} className={triggerClass(quiet, cn(!chip && "w-full", className), chip ? "idle" : undefined)}>
        <span className={cn("truncate", selected.length === 0 && "text-text-subtle")}>{selected.length ? selected.map((s) => s.label).join(", ") : placeholder}</span>
        <ChevronDown className={cn("shrink-0", chip ? "size-3.5 opacity-70" : "size-4 text-text-subtle", quiet && "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100")} aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={4} className={cn(floating, "z-50 w-[max(var(--radix-popover-trigger-width),14rem)] p-0")}>
          <PickerList multiple searchable={options.length >= 6} options={options.map((o) => ({ value: o.id, label: o.label }))} selected={shown} onPick={toggle} empty="Nothing to choose" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
