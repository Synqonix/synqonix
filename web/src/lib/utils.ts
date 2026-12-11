import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Our own font sizes (see globals.css) must be known as sizes, or a later `text-foreground` would drop them.
const twMerge = extendTailwindMerge({ extend: { classGroups: { "font-size": [{ text: ["small", "micro"] }] } } });

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
