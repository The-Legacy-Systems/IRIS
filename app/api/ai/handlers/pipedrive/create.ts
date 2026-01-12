// src/app/api/ai/agent/handlers/pipedrive/create.ts

import { pdFetchWithResolve } from "../../agent/utils/pdFetchWithResolve";
import { extractCommonFields } from "./utils";
import type { AgentOutput } from "../../agent/types";



export async function createEntity(
  userId: string,
  entity: "contact" | "deal" | "activity",
  prompt: string,
  extractedData?: {

  name?: string;
  title?: string;
  email?: string;
  phone?: string;
  org?: string;
  value?: number;
  date?: string;

  
  subject?: string;
  type?: "task" | "call" | "meeting";
  status?: "approved" | "pending" | "done";
  }
): Promise<AgentOutput> {

  const fallback = extractCommonFields(prompt);

 
  let name =
    extractedData?.title ||
    extractedData?.name ||
    fallback.name ||
    "New";

  if (entity === "deal") {
    name = name
      .replace(/aik|ek|make|create|banao|new|deal|budget|\$|\d+/gi, "")
      .trim();
  }


  const email = extractedData?.email || fallback.email || null;
  const phone = extractedData?.phone || fallback.phone || null;
  const org = extractedData?.org || fallback.org || null;
  const value = extractedData?.value ?? fallback.value ?? null;
  const date =
    extractedData?.date ||
    fallback.date ||
    new Date().toISOString().split("T")[0];

 
  if (entity === "deal") {
    const cleanTitle =
      name && name.length > 2 ? name : "Untitled Deal";

    const payload: any = {
      title: cleanTitle,
    };

    if (typeof value === "number") {
      payload.value = value;
    }

    const res = await pdFetchWithResolve(userId, "deals", "POST", payload);
    const created = (res as any)?.data || res;

    return {
      reply: ` Deal "${created?.title}" created successfully with value ${created?.value ?? 0}.`,
      handledBy: "pipedrive",
      success: true,
    };
  }



  if (entity === "activity") {
  
  let rawSubject =
    extractedData?.subject ||
    extractedData?.name ||
    fallback.name ||
    "";


  const cleaned = rawSubject
    .replace(
      /^(aik|ek|make|create|banao|add)\s+/i,
      ""
    )
    .replace(
      /\b(activity|task|type|status|approved|approves|pending|done)\b/gi,
      ""
    )
    .trim();

  const subject = cleaned.length > 1 ? cleaned : rawSubject || "General Task";

  const payload: any = {
    subject,
    type: extractedData?.type || "task",
    due_date: date,
  };

  if (
    extractedData?.status === "approved" ||
    extractedData?.status === "done"
  ) {
    payload.done = true;
  }

  const res = await pdFetchWithResolve(userId, "activities", "POST", payload);
  const created = (res as any)?.data || res;

  return {
    reply: ` Activity "${created.subject}" created (type: ${created.type}).`,
    handledBy: "pipedrive",
    success: true,
  };
}


 
  const payload: any = {
    name: name.trim(),
  };

  if (email) {
    payload.email = [{ value: email, label: "work", primary: true }];
  }

  if (phone) {
    payload.phone = [{ value: phone, label: "work", primary: true }];
  }

  if (org) {
    payload.org_name = org;
  }

  const res = await pdFetchWithResolve(userId, "persons", "POST", payload);
  const created = (res as any)?.data || res;

  return {
    reply: ` Contact "${created?.name || payload.name}" created successfully.`,
    handledBy: "pipedrive",
    success: true,
  };
}
