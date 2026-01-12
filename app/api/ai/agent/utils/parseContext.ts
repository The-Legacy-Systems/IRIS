// src/app/api/ai/agent/utils/parseContext.ts
import type { Message } from "../../../../types-interfaces/openai";

const MAX_CONTEXT_MESSAGES = 10;

/**
 * Parses context history string into an array of chat messages.
 */
export const parseContext = (context?: string | null): Message[] => {
  if (!context) return [];
  return context
    .split(/(?=^User:|^Assistant:)/m)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(-MAX_CONTEXT_MESSAGES)
    .map((chunk) => {
      const [roleLine, ...contentLines] = chunk.split(":");
      const role = roleLine.toLowerCase().includes("user") ? "user" : "assistant";
      const content = contentLines.join(":").trim().slice(0, 500);
      return { role, content } as Message;
    });
};
