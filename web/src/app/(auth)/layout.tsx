import Link from "next/link";
import { CheckCircle2, GitBranch, MessageSquare, Terminal } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const points = [
  { icon: CheckCircle2, text: "Boards, sprints and backlogs that stay out of your way" },
  { icon: GitBranch, text: "Branches, commits and pull requests linked to tasks" },
  { icon: Terminal, text: "Start a task from VS Code and get the branch for free" },
  { icon: MessageSquare, text: "Channels and threads right next to the work" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col">
        <header className="flex items-center justify-between px-6 py-4">
          <Link href="/" aria-label="Synqonix home"><Logo height={34} /></Link>
          <ThemeToggle />
        </header>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 pb-16">{children}</main>
      </div>
      <aside aria-hidden className="hidden border-l border-border bg-surface-sunken p-12 lg:flex lg:flex-col lg:justify-center">
        <div className="max-w-md">
          <h2 className="font-heading text-3xl font-semibold leading-10 tracking-tight">Project management built for developers</h2>
          <p className="mt-3 text-muted-foreground">Plan, build and ship from one place, in the browser or in your editor.</p>
          <ul className="mt-8 grid gap-4">
            {points.map((p) => (
              <li key={p.text} className="flex items-start gap-3 text-sm text-muted-foreground">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-text-subtle"><p.icon className="size-4" /></span>
                <span className="pt-1">{p.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
