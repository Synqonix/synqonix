import type { Metadata } from "next";
import { headers } from "next/headers";
import { Toaster } from "@/components/ui/toast";
import { DialogHost } from "@/components/ui/dialogs";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/lib/auth/auth-context";
import { QueryProvider } from "@/lib/query-provider";
import "./globals.css";

export const metadata: Metadata = {
  // Pages set their own title; it is shown as "Sign in · Synqonix".
  title: { template: "%s · Synqonix", default: "Synqonix" },
  description: "Project management built for developers: tasks, sprints and team chat, right inside VS Code.",
};

// Reading the per-request nonce makes every page render on request, which is what a nonce-based CSP needs.
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <ThemeProvider nonce={nonce} attribute="class" storageKey="synqonix-theme-v2" defaultTheme="light" enableSystem={false}>
          <QueryProvider>
            <AuthProvider>{children}</AuthProvider>
            <Toaster />
            <DialogHost />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
