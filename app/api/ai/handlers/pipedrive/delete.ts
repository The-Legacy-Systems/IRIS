// src/app/api/ai/agent/handlers/pipedrive/delete.ts

import { pdFetchWithResolve } from "../../agent/utils/pdFetchWithResolve";
import type { AgentOutput } from "../../agent/types";


export async function deleteEntity(
  userId: string,
  entity: "contact" | "deal" | "activity",
  prompt: string
): Promise<AgentOutput> {

  const endpoint =
    entity === "deal"
      ? "deals"
      : entity === "activity"
      ? "activities"
      : "persons";

 
  const cleanName = prompt
    .replace(
      /delete|remove|with name|named|deal|activity|contact|aik|ek|banao|karo/gi,
      ""
    )
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  if (!cleanName) {
    return {
      reply: "Please specify the name of the item to delete.",
      handledBy: "pipedrive",
      success: false,
    };
  }


  const res = await pdFetchWithResolve(
    userId,
    `${endpoint}?limit=100`,
    "GET"
  );

 
  const items: any[] = Array.isArray(res?.data)
    ? res.data
    : Array.isArray(res)
    ? res
    : [];

  if (!items.length) {
    return {
      reply: ` No ${entity}s found in your Pipedrive.`,
      handledBy: "pipedrive",
      success: false,
    };
  }

 
  const matched = items.find((item) => {
    const title =
      entity === "deal"
        ? item.title
        : entity === "activity"
        ? item.subject
        : item.name;

    return title?.toLowerCase().includes(cleanName);
  });

  if (!matched) {
    return {
      reply: ` No ${entity} found matching "${cleanName}".`,
      handledBy: "pipedrive",
      success: false,
    };
  }


  await pdFetchWithResolve(
    userId,
    `${endpoint}/${matched.id}`,
    "DELETE"
  );

  const deletedName =
    entity === "deal"
      ? matched.title
      : entity === "activity"
      ? matched.subject
      : matched.name;

  return {
    reply: ` ${entity.toUpperCase()} "${deletedName}" deleted successfully.`,
    handledBy: "pipedrive",
    success: true,
  };
}
