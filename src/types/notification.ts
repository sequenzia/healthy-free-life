export type NotificationType = "reminder" | "module_unlock" | "coach_message" | "alert";

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  emailSent: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  id: string;
  userId: string;
  emailReminders: boolean;
  weeklyReminderDay: number;
  weeklyReminderHour: number;
  weeklyReminderMinute: number;
  timezone: string;
}

export interface NotificationsResponse {
  notifications: Notification[];
  total: number;
  unreadCount: number;
  hasMore: boolean;
}

export interface UnreadCountResponse {
  unreadCount: number;
}
