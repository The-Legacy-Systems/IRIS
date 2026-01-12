// src/app/api/ai/agent/handlers/pipedrive/update.ts
import { pdFetchWithResolve } from "../../agent/utils/pdFetchWithResolve";
import { extractCommonFields } from "./utils";
import { getPipedriveContact } from "./search"; 
import type { AgentOutput } from "../../agent/types";

export async function updateEntity(
  userId: string,
  entity: "contact" | "deal" | "activity",
  promptOrData: string | Record<string, any>,
  name: string,
  email: string
): Promise<AgentOutput> {
  let id: string | undefined;
  let fields: any;


  if (typeof promptOrData === "string") {
    const prompt = promptOrData;
    const idMatch = prompt.match(/id\s*(\d+)/i);
    id = idMatch?.[1];
    fields = extractCommonFields(prompt);
  } else {
  
    fields = promptOrData;
    id = fields.id;
  }


  if (!id && entity === "contact") {
    const searchTerm = name || email;
    if (!searchTerm) {
      return {
        reply: "Cannot update: no ID, name, or email provided.",
        handledBy: "pipedrive",
        success: false,
      } as const;
    }

    const contactResult = await getPipedriveContact(userId, searchTerm);

    if (!contactResult || !contactResult.data?.length) {
      return {
        reply: `No contact found for "${searchTerm}" to update.`,
        handledBy: "pipedrive",
        success: false,
      } as const;
    }

   
    if (contactResult.data.length > 1) {
      const list = contactResult.data
        .map((c: any, i: number) => `${i + 1}. ${c.name} (${c.email?.[0]?.value || "no email"})`)
        .join("\n");

      return {
        reply: `Multiple contacts found for "${searchTerm}". Please specify the exact email or ID:\n${list}`,
        handledBy: "pipedrive",
        success: false,
      } as const;
    }

  
    id = String(contactResult.data[0].id);
  }


 
  const updatePayload: any = {};
  if (fields.name) updatePayload.name = fields.name;
  if (fields.phone && entity === "contact") {
    updatePayload.phone = [{ value: fields.phone, label: "work", primary: true }];
  }
  if (fields.email && entity === "contact") {
    updatePayload.email = [{ value: email, label: "work", primary: true }];
  }
  if (fields.org && entity === "contact") {
    updatePayload.org_name = fields.org;
  }
  if (fields.value && entity === "deal") {
    updatePayload.value = fields.value;
  }
  if (fields.date && entity === "activity") {
    updatePayload.due_date = fields.date;
  }

  if (Object.keys(updatePayload).length === 0) {
    return {
      reply: "No fields detected to update. Include name, phone, email, org, value, or date.",
      handledBy: "pipedrive",
      success: false,
    } as const;
  }

  const endpoint =
    entity === "deal"
      ? "deals"
      : entity === "activity"
        ? "activities"
        : "persons";

  const res = await pdFetchWithResolve(userId, `${endpoint}/${id}`, "PUT", updatePayload);

  return {
    reply: `${entity[0].toUpperCase() + entity.slice(1)} with ID ${id} updated successfully.`,
    handledBy: "pipedrive",
    success: true,
  } as const;
}
