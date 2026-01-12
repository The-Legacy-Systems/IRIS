// src/app/api/google/gmail/search/search.ts
import { getGmailClient } from "../client";

export async function searchEmails(
  userId: string,
  query: string,
  maxResults = 10
) {
  const gmail = await getGmailClient(userId);

  const res = await gmail.users.messages.list({
    userId: "me",
    q: query,
    maxResults,
  });

  return {
    success: true,
    messages: res.data.messages || [],
  };
}
