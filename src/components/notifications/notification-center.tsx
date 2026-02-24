"use client";

import { BellOff, CheckCheck, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useNotifications } from "@/contexts/notification-context";
import { NotificationItem } from "./notification-item";

export function NotificationCenter() {
  const {
    notifications,
    unreadCount,
    hasMore,
    isLoading,
    markAsRead,
    markAllAsRead,
    loadMore,
  } = useNotifications();

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between px-1 pb-2">
        <h2 className="text-sm font-semibold">Notifications</h2>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="xs"
            onClick={markAllAsRead}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            <CheckCheck className="mr-1 size-3" aria-hidden="true" />
            Mark all as read
          </Button>
        )}
      </div>
      <Separator />

      {notifications.length === 0 && !isLoading ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <BellOff className="mb-2 size-8 text-muted-foreground/50" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">No notifications yet</p>
          <p className="mt-1 text-xs text-muted-foreground/70">
            You&apos;ll see updates here when they arrive
          </p>
        </div>
      ) : (
        <ScrollArea className="max-h-[360px]">
          <div className="space-y-0.5 py-1" role="list" aria-label="Notification list">
            {notifications.map((notification) => (
              <div key={notification.id} role="listitem">
                <NotificationItem
                  notification={notification}
                  onMarkAsRead={markAsRead}
                />
              </div>
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center py-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={loadMore}
                disabled={isLoading}
                className="text-xs text-muted-foreground"
              >
                {isLoading ? (
                  <Loader2 className="mr-1 size-3 animate-spin" aria-hidden="true" />
                ) : null}
                Load more
              </Button>
            </div>
          )}

          {isLoading && notifications.length === 0 && (
            <div className="flex justify-center py-8">
              <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
            </div>
          )}
        </ScrollArea>
      )}
    </div>
  );
}
