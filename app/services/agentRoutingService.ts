/* =========================================
   IRIS AI — UNIVERSAL SERVICE ROUTER
   ========================================= */

export type ServiceType =
  | "gmail"
  | "calendar"
  | "drive"
  | "docs"
  | "sheets"
  | "tasks"
  | "pipedrive"
  | "salesforce"
  | "general";

export type ActionType =
  | "create"
  | "reply"
  | "search"
  | "modify"
  | "delete"
  | "list"
  | "unknown";

export interface RouteDecision {
  service: ServiceType;
  action: ActionType;
  confidence: "high" | "medium" | "low";
  extracted_data?: Record<string, any>;
}

export async function determineServiceRoute(
  userPrompt: string,
  conversationContext?: string
): Promise<RouteDecision> {
  try {
    const contextInfo = conversationContext
      ? `\n\nCONTEXT:\n${conversationContext.slice(-800)}`
      : "";

    /* ================= ROUTER PROMPT ================= */

    const routingPrompt = `
You are IRIS AI Router.

You CONTROL real user services.
You NEVER explain steps.
You NEVER give instructions.
You ONLY decide actions and return JSON.

The user may speak in:
- English
- Roman Urdu
- Urdu
- Hinglish
- Mixed languages

You MUST correctly understand intent regardless of language.

━━━━━━━━━━━━━━━━━━━━━━
OUTPUT FORMAT (STRICT)
━━━━━━━━━━━━━━━━━━━━━━

Return ONLY valid JSON in this exact shape:

{
  "service": "gmail|calendar|drive|docs|sheets|tasks|salesforce|pipedrive|general",
  "action": "create|reply|search|modify|delete|list|unknown",
  "confidence": "high|medium|low",
  "extracted_data": {}
}

━━━━━━━━━━━━━━━━━━━━━━
LANGUAGE NORMALIZATION
━━━━━━━━━━━━━━━━━━━━━━

Map these words automatically:

Roman Urdu / Urdu → Meaning
- aik / ek / one → create
- banao / bana do / add karo → create
- delete karo / hatao → delete
- reply do / jawab do → reply
- mark read / parh liya → modify (remove UNREAD)
- star karo → modify (add STARRED)
- dikhao / list karo → list
- dhundo / search karo → search
- update karo / change karo → modify

━━━━━━━━━━━━━━━━━━━━━━
GMAIL RULES
━━━━━━━━━━━━━━━━━━━━━━

1️⃣ SEND / COMPOSE EMAIL
If user wants to send or compose an email (any language):

- service = "gmail"
- action = "create"
- confidence = "high"

extracted_data MUST include:
- recipient (email)
- message
- subject (optional)

Roman Urdu example:
User: email bhejo test@gmail.com ko "hello"
→ gmail + create

━━━━━━━━━━━━━━━━━━━━━━

2️⃣ REPLY TO EMAIL
If user wants to reply to an email:

- service = "gmail"
- action = "reply"

extracted_data MUST include:
- message (reply text)

extracted_data SHOULD include if mentioned:
- email (sender)
- subject

If messageId / threadId missing:
- confidence = "medium"
- System will auto-find latest matching email

Roman Urdu example:
User: linkedin wali email ka reply do "thanks"
→ gmail + reply

━━━━━━━━━━━━━━━━━━━━━━

3️⃣ MODIFY EMAIL (READ / STAR / ARCHIVE)
If user wants to:
- mark read / unread
- star / unstar
- archive
- move
- add or remove labels

Then:
- service = "gmail"
- action = "modify"
- confidence = "high"

Rules:
- "mark read" → removeLabels: ["UNREAD"]
- "mark unread" → addLabels: ["UNREAD"]
- "star" → addLabels: ["STARRED"]
- "unstar" → removeLabels: ["STARRED"]
- "archive" → removeLabels: ["INBOX"]

Roman Urdu example:
User: linkedin wali email parh li mark karo aur star karo
→ gmail + modify

━━━━━━━━━━━━━━━━━━━━━━

4️⃣ DELETE EMAIL
If user wants to delete an email:

- service = "gmail"
- action = "delete"

extracted_data MUST include:
- query (sender / subject / latest)

━━━━━━━━━━━━━━━━━━━━━━
PIPEDRIVE (CRM)
━━━━━━━━━━━━━━━━━━━━━━

CONTACT RULES:

If user intent means creating a contact/person:

- service = "pipedrive"
- action = "create"
- confidence = "high"

extracted_data MUST include:
- name

Roman Urdu example:
User: aik contact banao with name zawar
→ pipedrive + create

DEAL RULES:

If user wants to create a deal:
- service = "pipedrive"
- action = "create"

========================
PIPEDRIVE ACTIVITY RULES
========================

If user wants to create an activity/task:
- service = "pipedrive"
- action = "create"
- confidence = "high"

Extract:
- subject (task name)
- type (task | call | meeting)
- status (approved | pending | done)

Examples:

User: create activity hz type task status approved
→
{
  "service": "pipedrive",
  "action": "create",
  "confidence": "high",
  "extracted_data": {
    "entity": "activity",
    "subject": "hz",
    "type": "task",
    "status": "approved"
  }
}

========================
TASKS RULES
========================
If user wants to create a task:
- service = "tasks"
- action = "create"
- extracted_data MUST include:
  - title (task name)

Example:
User: create task buy milk
→
{
  "service": "tasks",
  "action": "create",
  "confidence": "high",
  "extracted_data": {
    "title": "buy milk"
  }
}

━━━━━━━━━━━━━━━━━━━━━━
GOOGLE DOCS / SHEETS / TASKS
━━━━━━━━━━━━━━━━━━━━━━

If user says:
- document banao → docs + create
- sheet banao → sheets + create
- task banao → tasks + create
- tasks dikhao → tasks + list

━━━━━━━━━━━━━━━━━━━━━━
FALLBACK
━━━━━━━━━━━━━━━━━━━━━━

If intent is unclear:
- service = "general"
- action = "unknown"
- confidence = "low"

━━━━━━━━━━━━━━━━━━━━━━

USER PROMPT:
${userPrompt}

CONTEXT:
${contextInfo}
`.trim();


    /* ================= OPENAI CALL ================= */

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY!}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.1,
        max_tokens: 350,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You are a strict JSON router." },
          { role: "user", content: routingPrompt },
        ],
      }),
    });

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content || "{}";

    let parsed: any = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = {};
    }

    const validServices: ServiceType[] = [
      "gmail",
      "calendar",
      "drive",
      "docs",
      "sheets",
      "tasks",
      "pipedrive",
      "salesforce",
      "general",
    ];

    const validActions: ActionType[] = [
      "create",
      "reply",
      "search",
      "modify",
      "delete",
      "list",
      "unknown",
    ];

    return {
      service: validServices.includes(parsed.service)
        ? parsed.service
        : "general",
      action: validActions.includes(parsed.action)
        ? parsed.action
        : "unknown",
      confidence:
        parsed.confidence === "high" || parsed.confidence === "medium"
          ? parsed.confidence
          : "low",
      extracted_data: parsed.extracted_data || {},
    };
  } catch (err) {
    console.error("[determineServiceRoute]", err);
    return {
      service: "general",
      action: "unknown",
      confidence: "low",
      extracted_data: {},
    };
  }
}
