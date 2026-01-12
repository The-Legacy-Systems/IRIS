// src/app/api/ai/agent/utils/extractIntents.ts
import { Console } from "console";
import { callOpenAi } from "../../../../services/openaiService";
import type { Message } from "../../../../types-interfaces/openai";
import { parseContext } from "../utils/parseContext";
import { safeJsonParse } from "../utils/safeJsonParse";

export type CalendarIntentAction =
  | "list_calendar_events"
  | "create_calendar_event"
  | "delete_calendar_event"
  | "unknown";

export type CalendarIntent = {
  action: CalendarIntentAction;
  title?: string;
  start?: string;
  end?: string;
  deleteTitle?: string;
};

export type DocsIntentAction = "list_docs"|"create_doc" | "search_docs" | "unknown";

export type DocsIntent = {
  action: DocsIntentAction;
  title?: string;
  content?: string;
  query?: string;
};

export async function extractCalendarIntent(
  prompt: string,
  context?: string | null
): Promise<CalendarIntent> {
  const messages: Message[] = [
    {
      role: "system",
      content: `
You are an AI command parser for Google Calendar.

Always return only JSON describing what the user wants.
Infer time and intent even if the user doesn't use the word "create" explicitly.

Examples:

User: create meeting for tomorrow 4pm to 5pm iris meeting two
→
{
  "action": "create_calendar_event",
  "title": "iris meeting two",
  "start": "2025-11-25T16:00:00+05:00",
  "end": "2025-11-25T17:00:00+05:00"
}

User: list my meetings
→ { "action": "list_calendar_events" }

User: cancel iris meeting
→ { "action": "delete_calendar_event", "deleteTitle": "iris meeting" }

If uncertain, return { "action": "unknown" } only.
`.trim(),
    },
    ...(context ? parseContext(context) : []),
    { role: "user", content: prompt },
  ];

  const raw = (await callOpenAi(messages)).trim();
  return safeJsonParse<CalendarIntent>(raw, { action: "unknown" });
}

export async function extractDocsIntent(
  prompt: string,
  context?: string | null
): Promise<DocsIntent> {
  const messages: Message[] = [
    {
      role: "system",
      content: `
You are an AI command parser for Google Docs.
Always return ONLY JSON describing the user intent.
Do NOT include any explanations or extra text.

Supported actions:
- create_doc      → to create a new document
- list_docs       → to list all documents
- search_docs     → to search documents by keyword
- update_doc      → to update document title or content
- delete_doc      → to delete a document

Fields you may extract:
- title          → document name
- newTitle       → new name for renaming
- content        → document body/content
- query          → search keyword

Examples:

User: create a doc named Project Notes with content about AI integration
→
{
  "action": "create_doc",
  "title": "Project Notes",
  "content": "about AI integration"
}

User: list my documents
→
{
  "action": "list_docs"
}

User: show all docs
→
{
  "action": "list_docs"
}

User: search doc Project Plan
→
{
  "action": "search_docs",
  "query": "Project Plan"
}

User: rename Project Notes to AI Project Notes
→
{
  "action": "update_doc",
  "title": "Project Notes",
  "newTitle": "AI Project Notes"
}

User: update Project Notes content with new introduction
→
{
  "action": "update_doc",
  "title": "Project Notes",
  "content": "new introduction"
}

User: delete Project Notes
→
{
  "action": "delete_doc",
  "title": "Project Notes"
}

If unsure of user's intent, return ONLY:
{
  "action": "unknown"
}
`.trim(),
    },
    ...(context ? parseContext(context) : []),
    { role: "user", content: prompt },
  ];

  const raw = (await callOpenAi(messages)).trim();
  return safeJsonParse<DocsIntent>(raw, { action: "unknown" });
}

export async function extractSheetsIntent(
  prompt: string,
  context?: string | null
): Promise<{
  action:
    | "list_sheets"
    | "create_sheet"
    | "search_sheets"
    | "update_sheet"
    | "delete_sheet"
    | "unknown";
  title?: string;
  newTitle?: string;
  headers?: string[];
  query?: string;
}> {

  const messages: Message[] = [
    {
      role: "system",
      content: `
You are an AI command parser for Google Sheets.

Always return ONLY JSON describing what the user wants.
Do NOT include explanations or extra text.

Understand intent even if the user does not explicitly say
"create", "list", "update", or "delete".

Supported actions:
- create_sheet
- list_sheets
- search_sheets
- update_sheet
- delete_sheet

Fields you may extract:
- title (sheet name)
- newTitle (for renaming a sheet)
- headers (array of column headers)
- query (search keyword)

Examples:

User: create a sheet named sales report with columns name, amount, date
→
{
  "action": "create_sheet",
  "title": "sales report",
  "headers": ["name", "amount", "date"]
}

User: list my sheets
→
{
  "action": "list_sheets"
}

User: show all spreadsheets
→
{
  "action": "list_sheets"
}

User: search sheet sales
→
{
  "action": "search_sheets",
  "query": "sales"
}

User: rename sales sheet to sales 2025
→
{
  "action": "update_sheet",
  "title": "sales",
  "newTitle": "sales 2025"
}

User: update sales sheet headers name, email, phone
→
{
  "action": "update_sheet",
  "title": "sales",
  "headers": ["name", "email", "phone"]
}

User: delete sales sheet
→
{
  "action": "delete_sheet",
  "title": "sales"
}

If you are unsure of the user's intent,
return ONLY:
{
  "action": "unknown"
}

`.trim(),
    },
    ...(context ? parseContext(context) : []),
    { role: "user", content: prompt },
  ];

  const raw = (await callOpenAi(messages)).trim();
  console.log(raw)
  return safeJsonParse(raw, { action: "unknown" });
}
