// src\types-interfaces\googleTypes.ts

export type DriveFile = {
  id: string;
  name: string;
  mimeType: string;
  createdTime: string;
  modifiedTime: string;
  owners: { displayName: string; emailAddress: string }[];
  permissions: { role: string; type: string }[];
  webViewLink: string;
};

export type DriveWidgetProps = {
  files: DriveFile[];
};

export type CalendarEvent = {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: string;
  end: string;
  htmlLink: string;
};

export type CalendarWidgetProps = {
  events: CalendarEvent[];
};

export type GoogleTask = {
  id: string;
  title: string;
  notes?: string;
  due?: string;
  status?: string;
};

export interface GoogleApiError {
  code?: number;
  status?: number;
  message?: string;
}