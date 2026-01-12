// src/app/api/google/gmail/send/send.ts
import { getGmailClient } from "../client";
import { getUserIdFromCookies } from "@/app/api/utils/getUserIdFromCookies";
export async function sendEmail(
  to: string,
  subject: string,
  message: string
) {
  const userId=await getUserIdFromCookies();
  const gmail = await getGmailClient(userId);

  const raw = Buffer.from(
    `To: ${to}\nSubject: ${subject}\n\n${message}`
  )
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw },
  });

  return { success: true };
}
