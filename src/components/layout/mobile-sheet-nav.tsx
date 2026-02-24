"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Leaf, LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/auth-context";
import { sidebarNavGroups, adminNavGroup } from "@/lib/navigation";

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
        // Silently ignore
      }
    }

    fetchCount();
    const interval = setInterval(fetchCount, 60_000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [isAdmin]);

  return count;
}

export function MobileSheetNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { isAdmin } = useAuth();
  const alertCount = useAlertCount(isAdmin);

  const groups = isAdmin
    ? [...sidebarNavGroups, adminNavGroup]
    : sidebarNavGroups;

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden min-h-[44px] min-w-[44px]"
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
      >
        <Menu className="size-5" />
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="border-b border-sidebar-border px-4 py-4">
            <SheetTitle className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Leaf className="size-5" aria-hidden="true" />
              </div>
              <span>Metabolic Reboot</span>
            </SheetTitle>
          </SheetHeader>

          <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Full navigation">
            {groups.map((group, idx) => (
              <div key={group.label}>
                {idx > 0 && <Separator className="my-3" />}
                <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const isActive =
                      pathname === item.href ||
                      pathname.startsWith(item.href + "/");
                    const Icon = item.icon;

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                            "min-h-[44px] min-w-[44px]",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            isActive
                              ? "bg-accent text-accent-foreground"
                              : "text-foreground/70 hover:bg-accent/50 hover:text-foreground"
                          )}
                        >
                          <Icon className="size-5 shrink-0" aria-hidden="true" />
                          <span className="flex-1">{item.label}</span>
                          {item.href === "/admin/alerts" && alertCount > 0 && (
                            <span className="flex size-5 items-center justify-center rounded-full bg-destructive text-[11px] font-bold text-destructive-foreground">
                              {alertCount > 99 ? "99+" : alertCount}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <SheetFooter className="border-t border-sidebar-border">
            <button
              onClick={() => {
                setOpen(false);
                signOut({ callbackUrl: "/auth/sign-in" });
              }}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors min-h-[44px] text-foreground/70 hover:bg-accent/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LogOut className="size-5 shrink-0" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
