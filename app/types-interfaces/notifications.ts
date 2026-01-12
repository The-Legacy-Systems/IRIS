export type NotificationPriority = 'info' | 'warning' | 'critical';

export interface Notification {
  id: string;
  user_email: string;
  title: string;
  message?: string;
  source: string;
  priority: NotificationPriority;
  meta?: any;
  read: boolean;
  created_at: string;
}

export interface NotificationMessage {
  user_email: string;
  title: string;
  message: string;
  source: 'system' | 'google' | 'pipedrive' | 'salesforce';
  priority?: NotificationPriority;
  meta?: any;
}

export interface NotificationPrefs {
  user_email: string;
  channel_in_app: boolean;
  channel_email: boolean;
  channel_push: boolean;
  google_enabled: boolean;
  pipedrive_enabled: boolean;
  salesforce_enabled: boolean;
  min_priority: NotificationPriority;
}
