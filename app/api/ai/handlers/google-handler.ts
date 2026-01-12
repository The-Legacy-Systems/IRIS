import {
  getGmailUnreadCount,
  getDriveFiles,
  getCalendarEvents,
  getGoogleTasks,
  createGoogleDoc,
} from "@/app/api/ai/handlers/google";

import { callOpenAi } from "../../../services/openaiService";
import { safeJsonParse } from "../agent/utils/safeJsonParse";
import { parseContext } from "../agent/utils/parseContext";
import type { Message } from "../../../types-interfaces/openai";

/**
 * Decides which Google function to call based on user's prompt.
 */
export async function handleGoogleTask(userId: string, prompt: string, context?: string | null) {
  const sanitizedPrompt = prompt.trim().toLowerCase();

  // Gmail
  // Gmail
if (sanitizedPrompt.includes("gmail") || sanitizedPrompt.includes("email")) {
  const res = await getGmailUnreadCount(userId);
  if (!res.success)
    return { reply: res.message, handledBy: "google", success: false };

  const unread = res.data?.unreadCount ?? 0;
  if (!unread)
    return {
      reply: "You have no unread emails 🎉",
      handledBy: "google",
      success: true,
    };

  const msgs =
    res.data?.messages?.slice(0, 5).map(
      (m: any, i: number) => `${i + 1}. ${m.subject} — ${m.sender}`
    ) ?? [];

  return {
    reply: `You have ${unread} unread emails:\n\n${msgs.join("\n")}`,
    handledBy: "google",
    success: true,
  };
}


  // Drive
  if (sanitizedPrompt.includes("drive") || sanitizedPrompt.includes("file")) {
    const res = await getDriveFiles(userId);
    if (!res.success) return { reply: res.message, handledBy: "google", success: false };
    const files = res.data?.files || [];
    if (!files.length) return { reply: "No files found in Drive.", handledBy: "google", success: true };
    const list = files.slice(0, 10).map((f: any, i: number) => `${i + 1}. ${f.name}`);
    return { reply: "Your Drive files:\n\n" + list.join("\n"), handledBy: "google", success: true };
  }

  // Calendar
  if (sanitizedPrompt.includes("calendar") || sanitizedPrompt.includes("meeting") || sanitizedPrompt.includes("event")) {
    const res = await getCalendarEvents(userId);
    if (!res.success) return { reply: res.message, handledBy: "google", success: false };
    const events = res.data?.events || [];
    if (!events.length) return { reply: "No upcoming events.", handledBy: "google", success: true };
    const formatted = events.map((e: any, i: number) => `${i + 1}. ${e.summary} — ${e.start}`);
    return { reply: "Upcoming events:\n\n" + formatted.join("\n"), handledBy: "google", success: true };
  }

  // Docs
  if (sanitizedPrompt.includes("doc") || sanitizedPrompt.includes("document")) {
    const messages: Message[] = [
      { role: "system", content: `Return only JSON like {"title": "...", "content": "..."}` },
      ...(context ? parseContext(context) : []),
      { role: "user", content: prompt },
    ];
    const raw = (await callOpenAi(messages)).trim();
    const parsed = safeJsonParse(raw, { title: "Untitled Document", content: "" });
    const res = await createGoogleDoc(userId, parsed.title, parsed.content);
    return { reply: res.message, handledBy: "google", success: res.success };
  }

  // Tasks
  if (sanitizedPrompt.includes("task") || sanitizedPrompt.includes("to-do")) {
    const res = await getGoogleTasks(userId);
    if (!res.success) return { reply: res.message, handledBy: "google", success: false };
    const tasks = res.data?.tasks || [];
    if (!tasks.length) return { reply: "No tasks found.", handledBy: "google", success: true };
    const list = tasks.map((t: any, i: number) => `${i + 1}. ${t.title} — ${t.status}`);
    return { reply: "Your tasks:\n\n" + list.join("\n"), handledBy: "google", success: true };
  }

  return {
    reply:
      "I can manage your Google tools:\n• Gmail (emails)\n• Drive (files)\n• Calendar (events)\n• Docs (documents)\n• Tasks (to-dos)",
    handledBy: "google",
    success: false,
  };
}
