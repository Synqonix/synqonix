"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Search } from "lucide-react";
import { fieldBase, floating } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

export interface PickerOption { value: string; label: string; dot?: string; disabled?: boolean }

/** Reads `<option>` children (also inside fragments and arrays) so callers keep the native markup. */
function readOptions(children: React.ReactNode): PickerOption[] {
  const out: PickerOption[] = [];
  const walk = (nodes: React.ReactNode) => React.Children.forEach(nodes, (n) => {
    if (!React.isValidElement<{ children?: React.ReactNode; value?: string | number; disabled?: boolean; hidden?: boolean; "data-dot"?: string }>(n)) return;
    if (n.type === React.Fragment) return walk(n.props.children);
    if (n.type !== "option") return;
    if (n.props.hidden) return;
    const label = React.Children.toArray(n.props.children).join("");
    out.push({ value: String(n.props.value ?? label), label, dot: n.props["data-dot"], disabled: n.props.disabled });
  });
  walk(children);
  return out;
}

const SEARCH_FROM = 8;

/** The trigger look. `quiet` reads as plain text until hovered (property rows), like Notion and Linear. */
export function triggerClass(quiet?: boolean, className?: string, chip?: "idle" | "active") {
  return cn(
    chip
      ? cn("flex h-7 w-auto items-center gap-1.5 rounded-md border px-2.5 text-left font-sans text-small font-normal transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-focus/25 disabled:cursor-not-allowed disabled:opacity-60",
        chip === "active" ? "border-primary/40 bg-selected text-primary-text" : "border-border-strong bg-surface text-muted-foreground hover:bg-surface-hover hover:text-foreground")
      : quiet
      ? "group flex h-8 w-full min-w-0 font-sans font-normal items-center justify-between gap-2 rounded-md border border-transparent px-2 text-left text-small text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-focus/25 disabled:cursor-not-allowed disabled:text-text-subtle disabled:hover:bg-transparent data-[state=open]:bg-surface-hover"
      : cn(fieldBase, "flex h-8 w-auto items-center font-sans font-normal justify-between gap-2 border-border-strong px-2.5 text-left text-small hover:border-control"),
    className,
  );
}

export function PickerList({ options, selected, onPick, searchable, multiple, empty = "No matches" }: {
  options: PickerOption[]; selected: string[]; onPick: (v: string) => void; searchable?: boolean; multiple?: boolean; empty?: string;
}) {
  const [q, setQ] = React.useState("");
  const shown = options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase()));
  const [active, setActive] = React.useState(() => Math.max(0, options.findIndex((o) => selected.includes(o.value))));
  const list = React.useRef<HTMLDivElement>(null);
  const clamp = Math.min(active, Math.max(0, shown.length - 1));
  React.useEffect(() => { list.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: "nearest" }); }, [clamp, q]);
  const id = React.useId();

  const move = (d: number) => setActive(() => { const n = shown.length; if (!n) return 0; let i = clamp; for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!shown[i].disabled) return i; } return clamp; });
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { e.preventDefault(); const o = shown[clamp]; if (o && !o.disabled) onPick(o.value); }
  };

  return (
    <div onKeyDown={onKey}>
      {searchable && (
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="size-4 shrink-0 text-text-subtle" aria-hidden />
          <input
            autoFocus role="combobox" aria-expanded aria-controls={id} aria-label="Filter options" placeholder="Search"
            value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }}
            className="h-9 w-full bg-transparent text-small outline-none placeholder:text-text-subtle"
          />
        </div>
      )}
      <div ref={list} id={id} role="listbox" aria-multiselectable={multiple || undefined} tabIndex={searchable ? -1 : 0} className="max-h-64 overflow-y-auto p-1 outline-none">
        {shown.length === 0 && <p className="px-2 py-3 text-center text-small text-text-subtle">{empty}</p>}
        {shown.map((o, i) => {
          const on = selected.includes(o.value);
          return (
            <div
              key={o.value} role="option" aria-selected={on} aria-disabled={o.disabled || undefined} data-active={i === clamp}
              onMouseEnter={() => setActive(i)} onClick={() => !o.disabled && onPick(o.value)}
              className={cn("flex h-8 cursor-pointer select-none items-center gap-2 rounded-md px-2 text-small", i === clamp && "bg-surface-hover", o.disabled && "cursor-not-allowed opacity-45")}
            >
              {o.dot && <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: o.dot }} />}
              <span className="min-w-0 flex-1 truncate">{o.label}</span>
              {on && <Check className="size-4 shrink-0 text-primary-text" aria-hidden />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

type NativeProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value" | "defaultValue">;

/**
 * A dropdown with the native `<select>` API (`<option>` children, `value`/`defaultValue`, `onChange(e)` with
 * `e.target.value`, `name`/`required` for forms) drawn as a popover list: searchable once it has many options,
 * with arrow keys, Enter and Escape.
 */
export function Select({ quiet, chip, className, children, value, defaultValue, onChange, disabled, name, required, id, ...rest }: NativeProps & {
  quiet?: boolean; chip?: boolean | "neutral"; value?: string | number; defaultValue?: string | number; onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}) {
  const options = readOptions(children);
  const [inner, setInner] = React.useState(String(defaultValue ?? options[0]?.value ?? ""));
  const current = value !== undefined ? String(value) : inner;
  const [open, setOpen] = React.useState(false);
  const picked = options.find((o) => o.value === current) ?? options.find((o) => o.value === "" && current === "");
  const ariaLabel = rest["aria-label"];

  const pick = (v: string) => {
    setOpen(false);
    if (v === current) return;
    if (value === undefined) setInner(v);
    onChange?.({ target: { value: v, name }, currentTarget: { value: v, name } } as unknown as React.ChangeEvent<HTMLSelectElement>);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id} type="button" role="combobox" aria-expanded={open} aria-haspopup="listbox" aria-label={ariaLabel} disabled={disabled}
        className={triggerClass(quiet, className, chip ? (chip !== "neutral" && current !== "" ? "active" : "idle") : undefined)}
      >
        <span className={cn("flex min-w-0 items-center gap-2", !picked?.label && "text-text-subtle")}>
          {picked?.dot && <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: picked.dot }} />}
          <span className="truncate">{picked?.label ?? (current === "" ? "Select" : "")}</span>
        </span>
        <ChevronDown className={cn("shrink-0 transition-opacity", chip ? "size-3.5 opacity-70" : "size-4 text-text-subtle", quiet && "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100")} aria-hidden />
      </Popover.Trigger>
      {name && <input type="hidden" name={name} value={current} required={required} />}
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={4} onCloseAutoFocus={(e) => e.stopPropagation()}
          className={cn(floating, "z-50 w-[max(var(--radix-popover-trigger-width),12rem)] p-0")}>
          <PickerList options={options} selected={[current]} onPick={pick} searchable={options.length >= SEARCH_FROM} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
