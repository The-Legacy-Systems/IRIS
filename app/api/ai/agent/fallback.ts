// src/app/api/ai/agent/fallback.ts
import { AgentInput, AgentOutput } from "./types";


export async function handleFallback(input: AgentInput): Promise<AgentOutput> {
  const { prompt, userId } = input;

  console.warn(`[Fallback Triggered] No matching handler found for user: ${userId}`);
  console.log(" Unrecognized prompt:", prompt);

  return {
    reply: `
I'm not entirely sure how to handle that yet  
But here's what I can currently help you with:

 **Available integrations**
- Pipedrive → manage contacts, deals, and activities  
- Google → Gmail, Calendar, Drive, and Tasks  
- Salesforce → leads and opportunities  

 Try something like:
- "Show my Pipedrive contacts"
- "Create contact Zawar with phone 03043133339"
- "What's on my Google Calendar today?"
- "Create new lead in Salesforce"

Your last message was:  
> "${prompt.trim()}"
    `.trim(),
    handledBy: "fallback",
    success: false,
  };
}
