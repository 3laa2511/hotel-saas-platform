import type { ClockTime, LocalizedText } from "./common";

export type NotificationTone = "info" | "warning" | "danger";

export interface AppNotification {
  id: string;
  title: LocalizedText;
  body: LocalizedText;
  time: ClockTime;
  tone: NotificationTone;
  unread: boolean;
}