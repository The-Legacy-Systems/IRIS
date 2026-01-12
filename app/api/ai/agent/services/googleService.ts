// AI Agent → Google Service Bridge (NO OAuth HERE)

import {
  sendEmail,
  replyToEmail,
  searchEmails,
  modifyEmail,
  deleteEmail,
} from "@/app/api/google/gmail";

import { googleTools } from "@/app/api/ai/agent/tools/google-tools";
import { getDriveFiles } from "../../handlers/google";
import {
  extractCalendarIntent,
  extractDocsIntent,
  extractSheetsIntent,
} from "../utils/extractIntents";



export async function sendGmailEmail({
  userId,
  recipient,
  message,
  subject = "IRIS AI Email",
}: {
  userId: string;
  recipient: string;
  message: string;
  subject?: string;
}) {
  return await sendEmail(userId, recipient, subject, message);
}

export async function replyGmailEmail(
  userId: string,
  messageId: string,
  message: string
) {
  return await replyToEmail(userId, messageId, message);
}

export async function searchGmailEmails(
  userId: string,
  query: string
) {
  return await searchEmails(userId, query);
}

export async function modifyGmailEmail(
  userId: string,
  messageId: string,
  addLabels: string[] = [],
  removeLabels: string[] = []
) {
  return await modifyEmail(userId, messageId, addLabels, removeLabels);
}

export async function deleteGmailEmail(
  userId: string,
  messageId: string
) {
  return await deleteEmail(userId, messageId);
}

export async function handleGmail() {
  return {
    success: false,
    message: "Specify Gmail action (send, reply, search, modify, delete)",
  };
}

/* =========================
   DRIVE
========================= */

export async function handleDrive(userId: string) {
  const result = await getDriveFiles(userId);
  if (!result.success) return result;

  const files = result.data?.files ?? [];
  return {
    success: true,
    files: files.slice(0, 30).map((f: any, i: number) => `${i + 1}. ${f.name}`),
  };
}

/* =========================
   CALENDAR
========================= */

export async function handleCalendar(
  userId: string,
  prompt: string,
  context?: string | null
) {
  const intent = await extractCalendarIntent(prompt, context);

  switch (intent.action) {
    case "list_calendar_events":
      return await googleTools.google_calendar_list(userId);

    case "create_calendar_event":
      return await googleTools.google_calendar_create({
        userId,
        title: intent.title || "New Event",
        start: intent.start!,
        end: intent.end!,
      });

    case "delete_calendar_event":
      return await googleTools.google_calendar_delete({
        userId,
        eventId: intent.deleteTitle!,
      });

    default:
      return { success: false, message: "Unknown calendar action" };
  }
}

/* =========================
   DOCS
========================= */

export async function handleDocs(
  userId: string,
  prompt: string,
  context?: string | null
) {
  const intent = await extractDocsIntent(prompt, context);
  
  console.log(intent)

  switch (intent.action) {
    case "list_docs":
      return await googleTools.google_docs_list(userId)
    case "create_doc":
      return await googleTools.google_docs_create({
        userId,
        title: intent.title!,
        content: intent.content!,
      });

    case "search_docs":
      return await googleTools.google_docs_search({
        userId,
        query: intent.query!,
      });

    default:
      return { success: false, message: "Unknown docs action" };
  }
}

/* =========================
   SHEETS
========================= */

export async function handleSheets(
  userId: string,
  prompt: string,
  context?: string | null
) {
  const intent = await extractSheetsIntent(prompt, context);
  console.log("the intent is ",intent)

  switch (intent.action) {
    /* =========================
       CREATE
    ========================= */
    case "create_sheet":
      return await googleTools.google_sheets_create({
        userId,
        title: intent.title || "Untitled Sheet",
        headers: intent.headers || [],
      });

    /* =========================
       READ (LIST ALL)
    ========================= */
    case "list_sheets":
      return await googleTools.google_sheets_list(userId);

    /* =========================
       READ (SEARCH)
    ========================= */
    case "search_sheets":
      return await googleTools.google_sheets_search({
        userId,
        query: intent.query || "",
      });

    /* =========================
       FALLBACK
    ========================= */
    default:
      return {
        success: false,
        message: "Unknown sheets action",
      };
  }
}


/* =========================
   TASKS
========================= */

export async function handleTasks(userId: string) {
  return await googleTools.google_tasks_list(userId);
}
