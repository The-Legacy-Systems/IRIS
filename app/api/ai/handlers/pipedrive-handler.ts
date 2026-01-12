import { callOpenAi } from "../../../services/openaiService";
import { pdFetchWithResolve } from "../agent/utils/pdFetchWithResolve";
import { getPipedriveContact } from "./pipedrive/search";
import type { Message } from "../../../types-interfaces/openai";

/**
 * 🧠 Main AI handler for all Pipedrive-related tasks
 * Supports: contact/deal/activity list, search, create, delete, etc.
 */
export async function handlePipedriveTask(
  userId: string,
  prompt: string,
  context?: string | null
) {
  const sanitizedPrompt = prompt.trim();
  const lowerPrompt = sanitizedPrompt.toLowerCase();

  console.log("🧠 [Pipedrive] Handler invoked with:", sanitizedPrompt);

  // 🧭 1️⃣ Intent Classification (OpenAI-based)
  const intentMessages: Message[] = [
    {
      role: "system",
      content: `
You are IRIS Smart AI’s intent router for Pipedrive.
Return a lowercase string from this list:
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
      `.trim(),
    },
    { role: "user", content: sanitizedPrompt },
  ];

  const aiIntent = (await callOpenAi(intentMessages)).toLowerCase().trim();
  console.log("🧩 Detected Pipedrive Intent →", aiIntent);

  // 🧱 2️⃣ Determine entity type
  let entity: "contact" | "deal" | "activity" = "contact";
  let endpoint = "persons";

  if (aiIntent.includes("deal")) {
    entity = "deal";
    endpoint = "deals";
  } else if (aiIntent.includes("activity")) {
    entity = "activity";
    endpoint = "activities";
  }

  // 🧩 3️⃣ Helpers
  const normalizePipedriveList = (resRaw: any) => {
    if (Array.isArray(resRaw)) return { data: resRaw };
    if (resRaw?.data && Array.isArray(resRaw.data)) return { data: resRaw.data };
    const values = Object.values(resRaw).filter((v: any) => typeof v === "object");
    return { data: values };
  };

  const wantsList = /\b(list|show|view|get|display|fetch|pull)\b/i.test(lowerPrompt);
  const wantsCount = /\b(count|how many)\b/i.test(lowerPrompt);
  const wantsCreate = /\b(create|add|new|insert)\b/i.test(lowerPrompt);
  const wantsUpdate = /\b(update|change|edit|modify|set)\b/i.test(lowerPrompt);
  const wantsDelete = /\b(delete|remove|trash|archive)\b/i.test(lowerPrompt);
  const wantsSearch = /\b(find|search|lookup|show)\b/i.test(lowerPrompt) && /contact/i.test(lowerPrompt);

  // 🧠 4️⃣ Early detection for specific contact query
  const hasEmail = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(prompt);
  const hasPhone = /\+?\d{7,15}/.test(prompt);
  const hasId = /\bid\s*(\d{1,10})\b/i.test(prompt);
  const hasName = /contact\s+([A-Za-z\s]+)/i.test(prompt);

  if (entity === "contact" && (hasEmail || hasPhone || hasId || hasName)) {
    console.log("🧠 Early route override → Detected specific contact query");
    return await getPipedriveContact(userId, prompt);
  }

  // ==========================================================
  // 🟢 LIST (Contacts, Deals, Activities)
  // ==========================================================
  if (wantsList) {
    console.log("📋 [SmartAI] Generic list triggered for", entity);
    const resRaw: any = await pdFetchWithResolve(userId, `${endpoint}?limit=50`);
    const normalized = normalizePipedriveList(resRaw);
    const items = normalized.data || [];

    if (!items.length)
      return {
        reply: `No ${entity}s found in your Pipedrive.`,
        handledBy: "pipedrive",
        success: true,
      };

    const formatted = items.slice(0, 10).map((item: any, i: number) => {
      if (entity === "deal")
        return `${i + 1}. ${item.title} — ${item.status?.toUpperCase()} — $${item.value}`;
      if (entity === "activity")
        return `${i + 1}. ${item.subject} — ${item.type} — ${item.due_date}`;
      const phone = item.phone?.[0]?.value || "";
      const email = item.email?.[0]?.value || "";
      return `${i + 1}. ${item.name}${email ? ` — ${email}` : ""}${
        phone ? ` — ${phone}` : ""
      }`;
    });

    return {
      reply: `Your ${entity}s:\n\n${formatted.join("\n")}`,
      handledBy: "pipedrive",
      success: true,
    };
  }

  // ==========================================================
  // 🟣 COUNT
  // ==========================================================
  if (wantsCount) {
    console.log("🔢 [SmartAI] Counting", entity);
    const resRaw: any = await pdFetchWithResolve(userId, `${endpoint}?limit=500`);
    const normalized = normalizePipedriveList(resRaw);
    const total = normalized.data?.length ?? 0;
    return {
      reply: `You have ${total} ${entity}${total === 1 ? "" : "s"} in Pipedrive.`,
      handledBy: "pipedrive",
      success: true,
    };
  }

  // ==========================================================
  // 🔍 SEARCH CONTACT (AI-Driven Smart Match)
  // ==========================================================
  if (wantsSearch && entity === "contact") {
    console.log("🔍 Detected contact search intent → routing to getPipedriveContact()");
    return await getPipedriveContact(userId, prompt);
  }

  // ==========================================================
  // 🟢 CREATE
  // ==========================================================
  if (wantsCreate) {
    console.log("➕ [SmartAI] Create request for", entity);
    const nameMatch = sanitizedPrompt.match(/(?:named|called)?\s*([A-Za-z0-9\s]+)/i);
    const name = nameMatch?.[1]?.trim() || "Untitled";

    if (entity === "deal") {
      const payload = { title: name };
      await pdFetchWithResolve(userId, "deals", "POST", payload);
      return {
        reply: `✅ Deal "${name}" created successfully.`,
        handledBy: "pipedrive",
        success: true,
      };
    }

    if (entity === "activity") {
      const payload = {
        subject: name,
        type: "task",
        due_date: new Date().toISOString().split("T")[0],
      };
      await pdFetchWithResolve(userId, "activities", "POST", payload);
      return {
        reply: `✅ Activity "${name}" created successfully.`,
        handledBy: "pipedrive",
        success: true,
      };
    }

    const payload = { name };
    await pdFetchWithResolve(userId, "persons", "POST", payload);
    return {
      reply: `✅ Contact "${name}" created successfully.`,
      handledBy: "pipedrive",
      success: true,
    };
  }

  // ==========================================================
  // 🟡 UPDATE
  // ==========================================================
  if (wantsUpdate) {
    console.log("✏️ [SmartAI] Update intent detected");
    return {
      reply:
        "Updating records is supported but not detailed here. Use 'update deal/contact/activity' with an ID or name.",
      handledBy: "pipedrive",
      success: false,
    };
  }

  // ==========================================================
  // 🔴 DELETE
  // ==========================================================
  if (wantsDelete) {
    console.log("🗑️ [SmartAI] Delete request detected");
    const match = sanitizedPrompt.match(/id\s*(\d+)/i);
    const id = match?.[1];
    if (!id)
      return {
        reply: "Please specify an ID to delete.",
        handledBy: "pipedrive",
        success: false,
      };
    await pdFetchWithResolve(userId, `${endpoint}/${id}`, "DELETE");
    return {
      reply: `🗑️ ${entity} with ID ${id} deleted successfully.`,
      handledBy: "pipedrive",
      success: true,
    };
  }

  // ==========================================================
  // ⚪ DEFAULT HELP
  // ==========================================================
  console.log("ℹ️ [SmartAI] Falling back to help message");
  return {
    reply:
      'I can work with your Pipedrive data. Try:\n' +
      '• "Fetch contact zawar@malil.com"\n' +
      '• "Find contact Ali"\n' +
      '• "List my contacts"\n' +
      '• "Count my deals"\n' +
      '• "Create contact Haris"\n' +
      '• "Delete deal ID 4"',
    handledBy: "pipedrive",
    success: false,
  };
}
