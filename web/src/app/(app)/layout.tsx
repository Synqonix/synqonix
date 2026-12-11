"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useEffect } from "react";
import { Logo } from "@/components/logo";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Rail } from "@/components/shell/rail";
import { UserMenu } from "@/components/shell/user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { api } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { saveLastPage } from "@/lib/last-page";
import { useQuery } from "@/lib/use-query";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, status, retry } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const signedIn = status === "authenticated" && !!user;
  const workspaces = useQuery(["/api/v1/workspaces", "app/(app)/layout:0", signedIn], () => (signedIn ? api.GET("/api/v1/workspaces") : Promise.resolve({ data: [] as { id: string; name: string }[], error: undefined })));

  useEffect(() => {
    if (status !== "anonymous") return;
    // Come back to where they were headed (e.g. the editor's sign-in handshake) after logging in.
    const here = window.location.pathname + window.location.search;
    router.replace(here === "/dashboard" || here === "/" ? "/login" : `/login?next=${encodeURIComponent(here)}`);
  }, [status, router, pathname]);

  // Remember where they are, so the next visit to the dashboard (or the app) can pick up from here.
  const userId = user?.id;
  useEffect(() => {
    if (userId) saveLastPage(userId, window.location.pathname + window.location.search);
  }, [userId, pathname]);

  if (status === "error") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        <p>We could not reach Synqonix. Your session is still saved.</p>
        <Button variant="outline" size="sm" onClick={retry}>Try again</Button>
      </div>
    );
  }
  if (!signedIn) {
    return <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Loading…</div>;
  }

  const activeId = /^\/w\/([^/]+)/.exec(pathname)?.[1] ?? null;
  const inWorkspace = activeId !== null;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:outline-2 focus:outline-focus">Skip to content</a>
      <header className="synqonix-topbar grid h-11 shrink-0 grid-cols-[1fr_minmax(0,36rem)_1fr] items-center gap-3 px-3">
        <Link href="/dashboard" aria-label="Synqonix home" className="w-fit rounded-md px-1"><Logo height={22} /></Link>
        <div className="w-full">
          {inWorkspace && (
            <button
              onClick={() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
              aria-label="Search"
              className="flex h-8 w-full items-center gap-2 rounded-full border border-border-strong bg-surface px-3 font-sans text-small font-normal text-text-subtle transition-colors hover:border-muted-foreground hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <Search className="size-4" aria-hidden />
              <span>Search</span>
              <span className="ml-auto flex gap-1"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
            </button>
          )}
        </div>
        <div className="flex items-center justify-end gap-1">
          <NotificationBell />
          <ThemeToggle />
          <div className="ml-1 md:hidden"><UserMenu /></div>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 gap-1.5 px-1.5 pb-1.5">
        <Rail workspaces={workspaces.data ?? []} activeId={activeId} />
        {inWorkspace ? (
          <main id="main" tabIndex={-1} className="flex min-h-0 min-w-0 flex-1 gap-1.5 outline-none">{children}</main>
        ) : (
          <main id="main" tabIndex={-1} className="min-h-0 min-w-0 flex-1 overflow-y-auto rounded-lg border border-border bg-background shadow-card outline-none">
            <div className="mx-auto w-full max-w-5xl px-6 py-8">{children}</div>
          </main>
        )}
      </div>
    </div>
  );
}
