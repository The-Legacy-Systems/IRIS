// src/app/api/google/gmail/reply/reply.ts
import { getGmailClient } from "../client";

export async function replyToEmail(
  userId: string,
  messageId: string,
  threadId: string,
  to: string,
  body: string
) {
  const gmail = await getGmailClient(userId);

  const raw = Buffer.from(
    `To: ${to}
In-Reply-To: ${messageId}
References: ${messageId}

${body}`
  )
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw,
      threadId,
    },
  });

  return { success: true };
}
