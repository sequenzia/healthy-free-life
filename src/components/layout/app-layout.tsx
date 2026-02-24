"use client";

import { SkipToContent } from "./skip-to-content";
import { SidebarNav } from "./sidebar-nav";
import { MobileBottomNav } from "./mobile-nav";
import { AppHeader } from "./app-header";

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipToContent />
      <div className="flex h-dvh flex-col md:flex-row">
        <SidebarNav />

        <div className="flex flex-1 flex-col overflow-hidden">
          <AppHeader />

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 overflow-y-auto pb-20 md:pb-0"
          >
            <div className="mx-auto w-full max-w-7xl p-4 md:p-6 lg:p-8">
              {children}
            </div>
          </main>
        </div>

        <MobileBottomNav />
      </div>
    </>
  );
}
