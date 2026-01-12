// src/app/api/google/gmail/delete/delete.ts
import { getGmailClient } from "../client";

export async function deleteEmail(userId: string, messageId: string) {
  const gmail = await getGmailClient(userId);

  await gmail.users.messages.delete({
    userId: "me",
    id: messageId,
  });

  return { success: true };
}
