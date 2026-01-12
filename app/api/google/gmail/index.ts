// src/app/api/google/gmail/index.ts
export { sendEmail } from "./send/send";
export { replyToEmail } from "./reply/reply";
export { searchEmails } from "./search/search";
export { modifyEmail } from "./modify/modif";
export { deleteEmail } from "./delete/delete";
import { getGmailClient } from "./client";
import { getUserIdFromCookies } from "@/app/api/utils/getUserIdFromCookies";


export async function listEmails(
  maxResults: number = 20,
  query: string = ""
) {

  const userId=await getUserIdFromCookies();
  const gmail = await getGmailClient(userId);

  // Step 1: list message IDs
  const res = await gmail.users.messages.list({
    userId: "me",
    maxResults,
    q: query, // e.g: "is:unread", "from:xyz@gmail.com"
  });

  const messages = res.data.messages || [];

  if (!messages.length) {
    return {
      success: true,
      data: [],
    };
  }

  // Step 2: fetch full message details
  const emailPromises = messages.map(async (msg) => {
    const detail = await gmail.users.messages.get({
      userId: "me",
      id: msg.id!,
      format: "metadata",
      metadataHeaders: ["From", "To", "Subject", "Date"],
    });

    const headers = detail.data.payload?.headers || [];

    const getHeader = (name: string) =>
      headers.find((h) => h.name === name)?.value || "";

    return {
      id: msg.id,
      threadId: detail.data.threadId,
      from: getHeader("From"),
      to: getHeader("To"),
      subject: getHeader("Subject"),
      date: getHeader("Date"),
      snippet: detail.data.snippet,
    };
  });

  const emails = await Promise.all(emailPromises);

  return {
    success: true,
    data: emails,
  };
}