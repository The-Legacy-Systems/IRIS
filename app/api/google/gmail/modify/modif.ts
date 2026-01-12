// src/app/api/google/gmail/modify/modify.ts
import { getGmailClient } from "../client";

export async function modifyEmail(
  userId: string,
  messageId: string,
  addLabels: string[] = [],
  removeLabels: string[] = []
) {
  const gmail = await getGmailClient(userId);

  await gmail.users.messages.modify({
    userId: "me",
    id: messageId,
    requestBody: {
      addLabelIds: addLabels,
      removeLabelIds: removeLabels,
    },
  });

  return { success: true };
}
