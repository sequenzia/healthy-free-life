"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/auth-context";
import { sidebarNavGroups, adminNavGroup, type NavItem } from "@/lib/navigation";
import { Leaf, LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

function NavLink({
  item,
  collapsed,
  badge,
}: {
  item: NavItem;
  collapsed?: boolean;
  badge?: number;
}) {
  const pathname = usePathname();
  const isActive =
    pathname === item.href || pathname.startsWith(item.href + "/");
  const Icon = item.icon;

  const link = (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
        "min-h-[44px] min-w-[44px]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isActive
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
        collapsed && "justify-center px-2"
      )}
    >
      <span className="relative">
        <Icon className="size-5 shrink-0" aria-hidden="true" />
        {badge != null && badge > 0 && collapsed && (
          <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </span>
      {!collapsed && (
        <>
          <span className="flex-1">{item.label}</span>
          {badge != null && badge > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-destructive text-[11px] font-bold text-destructive-foreground">
              {badge > 99 ? "99+" : badge}
            </span>
          )}
        </>
      )}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    );
  }

  return link;
}

function useAlertCount(isAdmin: boolean): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isAdmin) return;

    let mounted = true;

    async function fetchCount() {
      try {
        const res = await fetch("/api/admin/alerts?action=count");
        if (res.ok) {
          const data = await res.json();
          if (mounted) setCount(data.count ?? 0);
        }
      } catch {
        // Silently ignore - badge is non-critical
      }
    }

    fetchCount();
    const interval = setInterval(fetchCount, 60_000); // poll every 60s

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [isAdmin]);

  return count;
}

export function SidebarNav() {
  const { isAdmin } = useAuth();
  const alertCount = useAlertCount(isAdmin);

  const groups = isAdmin
    ? [...sidebarNavGroups, adminNavGroup]
    : sidebarNavGroups;

  return (
    <aside
      className="hidden md:flex md:w-60 lg:w-64 flex-col border-r border-sidebar-border bg-sidebar"
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="flex h-16 items-center gap-2 px-4 border-b border-sidebar-border">
        <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Leaf className="size-5" aria-hidden="true" />
        </div>
        <span className="text-lg font-semibold text-sidebar-foreground">
          Metabolic Reboot
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {groups.map((group, idx) => (
          <div key={group.label}>
            {idx > 0 && <Separator className="my-3" />}
            <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    badge={item.href === "/admin/alerts" ? alertCount : undefined}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <button
          onClick={() => signOut({ callbackUrl: "/auth/sign-in" })}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors min-h-[44px] text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <LogOut className="size-5 shrink-0" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
