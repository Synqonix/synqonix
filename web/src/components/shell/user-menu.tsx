"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, LogOut, Shield, User as UserIcon } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { focusRing } from "@/components/ui/styles";
import { useAuth } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils";

export function UserMenu({ placement = "below" }: { placement?: "below" | "right" }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Account menu" className={cn("rounded-full", focusRing)}>
        <Avatar name={user.name} size={32} rounded="full" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side={placement === "right" ? "right" : "bottom"} align={placement === "right" ? "end" : "end"} className="w-64">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar name={user.name} size={36} rounded="full" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild icon={<UserIcon />}><Link href="/settings/profile">Profile</Link></DropdownMenuItem>
        <DropdownMenuItem asChild icon={<Shield />}><Link href="/settings/security">Security and API tokens</Link></DropdownMenuItem>
        <DropdownMenuItem asChild icon={<Bell />}><Link href="/settings/notifications">Notification settings</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<LogOut />} onSelect={() => void logout().then(() => router.replace("/login"))}>Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
