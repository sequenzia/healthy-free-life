"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useAuth } from "@/contexts/auth-context";
import type {
  Notification,
  NotificationsResponse,
  UnreadCountResponse,
} from "@/types/notification";

const POLL_INTERVAL_MS = 30_000; // 30 seconds
const PAGE_SIZE = 20;

interface NotificationContextValue {
  notifications: Notification[];
  unreadCount: number;
  total: number;
  hasMore: boolean;
  isLoading: boolean;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T | null> {
  try {
    const response = await fetch(url, options);
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Inner provider that handles notification state for a specific user.
 * Remounted via key when user changes, which naturally resets all state.
 */
function NotificationProviderInner({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isOpenRef = useRef(false);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const fetchNotifications = useCallback(async (offset = 0, append = false) => {
    const data = await fetchJson<NotificationsResponse>(
      `/api/notifications?limit=${PAGE_SIZE}&offset=${offset}`,
    );
    if (!data) return;

    setNotifications((prev) => (append ? [...prev, ...data.notifications] : data.notifications));
    setTotal(data.total);
    setUnreadCount(data.unreadCount);
    setHasMore(data.hasMore);
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    const data = await fetchJson<UnreadCountResponse>("/api/notifications/unread-count");
    if (data) {
      setUnreadCount(data.unreadCount);
    }
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    await fetchNotifications(0, false);
    setIsLoading(false);
  }, [fetchNotifications]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading) return;
    setIsLoading(true);
    await fetchNotifications(notifications.length, true);
    setIsLoading(false);
  }, [hasMore, isLoading, notifications.length, fetchNotifications]);

  const markAsRead = useCallback(async (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notificationId ? { ...n, isRead: true } : n,
      ),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    await fetchJson("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId }),
    });
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    await fetchJson("/api/notifications/read-all", {
      method: "POST",
    });
  }, []);

  // Load notifications on mount
  useEffect(() => {
    let cancelled = false;

    async function loadInitial() {
      const data = await fetchJson<NotificationsResponse>(
        `/api/notifications?limit=${PAGE_SIZE}&offset=0`,
      );
      if (cancelled || !data) return;
      setNotifications(data.notifications);
      setTotal(data.total);
      setUnreadCount(data.unreadCount);
      setHasMore(data.hasMore);
    }

    loadInitial();

    return () => {
      cancelled = true;
    };
  }, []);

  // Poll for new notifications
  useEffect(() => {
    pollTimerRef.current = setInterval(() => {
      if (isOpenRef.current) {
        fetchNotifications(0, false);
      } else {
        fetchUnreadCount();
      }
    }, POLL_INTERVAL_MS);

    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [fetchNotifications, fetchUnreadCount]);

  // When the notification center opens, refresh the list
  const handleSetIsOpen = useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (open) {
        fetchNotifications(0, false);
      }
    },
    [fetchNotifications],
  );

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount,
      total,
      hasMore,
      isLoading,
      isOpen,
      setIsOpen: handleSetIsOpen,
      markAsRead,
      markAllAsRead,
      loadMore,
      refresh,
    }),
    [
      notifications,
      unreadCount,
      total,
      hasMore,
      isLoading,
      isOpen,
      handleSetIsOpen,
      markAsRead,
      markAllAsRead,
      loadMore,
      refresh,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

const EMPTY_CONTEXT: NotificationContextValue = {
  notifications: [],
  unreadCount: 0,
  total: 0,
  hasMore: false,
  isLoading: false,
  isOpen: false,
  setIsOpen: () => {},
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  loadMore: async () => {},
  refresh: async () => {},
};

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  if (!user) {
    return (
      <NotificationContext.Provider value={EMPTY_CONTEXT}>
        {children}
      </NotificationContext.Provider>
    );
  }

  // Key on user.id so when user changes, the inner provider remounts and resets state
  return (
    <NotificationProviderInner key={user.id}>
      {children}
    </NotificationProviderInner>
  );
}

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
}
