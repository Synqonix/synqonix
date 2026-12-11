/** Shared class fragments so every control focuses, disables and animates the same way. */

/** Keyboard focus: a 2px outline offset from the control. */
export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** Text-field look: control border, soft ring on focus. */
export const fieldBase =
  "w-full rounded-md border border-control bg-surface text-sm text-foreground placeholder:text-text-subtle transition-colors hover:border-muted-foreground focus-visible:border-focus focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-focus/25 disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-text-subtle disabled:hover:border-control aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:ring-danger/25";

/** Floating surfaces: menus, popovers, tooltips. */
export const floating = "rounded-lg border border-border bg-surface text-foreground shadow-menu";
