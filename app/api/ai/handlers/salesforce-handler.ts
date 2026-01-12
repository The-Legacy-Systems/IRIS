// src/app/api/ai/agent/handlers/salesforce-handler.ts
import { callOpenAi } from "../../../services/openaiService";
import { sfFetch } from "../../../lib/salesforceClient"; // your existing API utility
import { safeJsonParse } from "../agent/utils/safeJsonParse";
import type { Message } from "../../../types-interfaces/openai";

/**
 * Main Salesforce handler — interprets prompt and calls Salesforce APIs.
 */
export async function handleSalesforceTask(userId: string, prompt: string, context?: string | null) {
  const sanitizedPrompt = prompt.trim();
  const lowerPrompt = sanitizedPrompt.toLowerCase();

  // 🔹 Step 1 — Identify user intent
  const intentMessages: Message[] = [
    {
      role: "system",
      content: `
You are an intent router for Salesforce.
Return one of these lowercase strings:
- list leads
- list contacts
- list opportunities
- create lead
- create contact
- create opportunity
- count leads
- count contacts
- count opportunities
- search lead
- search contact
- search opportunity
- delete lead
- delete contact
- delete opportunity
- none
      `.trim(),
    },
    { role: "user", content: sanitizedPrompt },
  ];

  const aiIntent = (await callOpenAi(intentMessages)).toLowerCase().trim();
  console.log("Detected Salesforce Intent →", aiIntent);

  // 🔹 Step 2 — Determine entity
  let entity: "lead" | "contact" | "opportunity" = "lead";
  let endpoint = "Lead";

  if (aiIntent.includes("contact")) {
    entity = "contact";
    endpoint = "Contact";
  } else if (aiIntent.includes("opportunit")) {
    entity = "opportunity";
    endpoint = "Opportunity";
  }

  // 🔹 Step 3 — Intent matchers
  const wantsList = /\b(list|show|get|view)\b/i.test(lowerPrompt);
  const wantsCount = /\b(count|how many)\b/i.test(lowerPrompt);
  const wantsCreate = /\b(create|add|new|insert)\b/i.test(lowerPrompt);
  const wantsDelete = /\b(delete|remove|trash)\b/i.test(lowerPrompt);
  const wantsSearch = /\b(find|search|lookup)\b/i.test(lowerPrompt);

  // ---------------- LIST ----------------
  if (wantsList) {
    const records = await sfFetch(userId, `query/?q=SELECT+Id,Name+FROM+${endpoint}+LIMIT+20`);
    if (!records?.records?.length)
      return { reply: `No ${entity}s found in Salesforce.`, handledBy: "salesforce", success: true };

    const formatted = records.records.map((r: any, i: number) => `${i + 1}. ${r.Name} (ID: ${r.Id})`);
    return { reply: `Your ${entity}s:\n\n${formatted.join("\n")}`, handledBy: "salesforce", success: true };
  }

  // ---------------- COUNT ----------------
  if (wantsCount) {
    const records = await sfFetch(userId, `query/?q=SELECT+COUNT()+FROM+${endpoint}`);
    const total = records?.totalSize ?? 0;
    return { reply: `You have ${total} ${entity}${total === 1 ? "" : "s"} in Salesforce.`, handledBy: "salesforce", success: true };
  }

  // ---------------- SEARCH ----------------
  if (wantsSearch) {
    const match = sanitizedPrompt.match(/(?:named|called)?\s*([A-Za-z0-9\s]+)/i);
    const query = match?.[1]?.trim();
    if (!query)
      return { reply: "Please specify a name to search.", handledBy: "salesforce", success: false };

    const records = await sfFetch(userId, `query/?q=SELECT+Id,Name+FROM+${endpoint}+WHERE+Name+LIKE+'%${query}%'`);
    if (!records?.records?.length)
      return { reply: `No ${entity} found named "${query}".`, handledBy: "salesforce", success: true };

    const formatted = records.records.slice(0, 10).map((r: any, i: number) => `${i + 1}. ${r.Name} (ID: ${r.Id})`);
    return { reply: `Found ${entity}s:\n\n${formatted.join("\n")}`, handledBy: "salesforce", success: true };
  }

  // ---------------- CREATE ----------------
  if (wantsCreate) {
    const messages: Message[] = [
      {
        role: "system",
        content: `Extract object fields as JSON. Example: {"Name":"John Doe","Company":"ACME"} for Salesforce ${entity}`,
      },
      { role: "user", content: sanitizedPrompt },
    ];
    const raw = await callOpenAi(messages);
    const parsed = safeJsonParse(raw, { Name: "Untitled" });

    const res = await sfFetch(userId, `sobjects/${endpoint}`, "POST", parsed);
    return {
      reply: res?.id ? `${entity} "${parsed.Name}" created successfully.` : `Failed to create ${entity}.`,
      handledBy: "salesforce",
      success: !!res?.id,
    };
  }

  // ---------------- DELETE ----------------
  if (wantsDelete) {
    const idMatch = sanitizedPrompt.match(/id\s*(\w+)/i);
    const id = idMatch?.[1];
    if (!id) return { reply: "Please specify the record ID to delete.", handledBy: "salesforce", success: false };

    const res = await sfFetch(userId, `sobjects/${endpoint}/${id}`, "DELETE");
    return {
      reply: res?.success ? `${entity} with ID ${id} deleted.` : `Failed to delete ${entity}.`,
      handledBy: "salesforce",
      success: !!res?.success,
    };
  }

  // ---------------- DEFAULT HELP ----------------
  return {
    reply:
      "I can work with your Salesforce CRM.\nTry:\n" +
      '• "List my leads"\n' +
      '• "Count my contacts"\n' +
      '• "Search opportunity Tesla"\n' +
      '• "Create lead named John"\n' +
      '• "Delete contact ID 003XYZ"',
    handledBy: "salesforce",
    success: false,
  };
}
