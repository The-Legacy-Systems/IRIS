// src/app/api/ai/agent/handlers/pipedrive/intent.ts
import { callOpenAi } from "../../../../services/openaiService";
import type { Message } from "../../../../types-interfaces/openai";

export type PipedriveIntent =
  | "list contacts"
  | "create contact"
  | "update contact"
  | "delete contact"
  | "list deals"
  | "create deal"
  | "update deal"
  | "delete deal"
  | "list activities"
  | "create activity"
  | "update activity"
  | "count contacts"
  | "count deals"
  | "count activities"
  | "search contact"
  | "none";

export async function detectPipedriveIntent(prompt: string): Promise<PipedriveIntent> {
  const messages: Message[] = [
    {
      role: "system",
     content: `
You are IRIS Smart AI’s intent router.
Classify what the user wants to do with Pipedrive data.
Return ONLY one lowercase string from this list:
- list contacts
- create contact
- update contact
- delete contact
- list deals
- create deal
- update deal
- delete deal
- list activities
- create activity
- update activity
- count contacts
- count deals
- count activities
- search contact
- none

Rules:
- "fetch contact", "get contact", "find contact", "lookup contact", "show contact", or any email/phone → "search contact"
- "list", "show all", "view all" → "list contacts"
- "how many" or "count" → "count contacts"
- "add", "make", or "new" → "create contact"
- "remove", "delete" → "delete contact"
- "edit", "modify", "change" → "update contact"
`.trim(),

    },
    { role: "user", content: prompt },
  ];

  const raw = (await callOpenAi(messages)).trim().toLowerCase();
  const allowed: PipedriveIntent[] = [
    "list contacts",
    "create contact",
    "update contact",
    "delete contact",
    "list deals",
    "create deal",
    "update deal",
    "delete deal",
    "list activities",
    "create activity",
    "update activity",
    "count contacts",
    "count deals",
    "count activities",
    "search contact",
    "none",
  ];

  if (allowed.includes(raw as PipedriveIntent)) {
    return raw as PipedriveIntent;
  }

  return "none";
}
