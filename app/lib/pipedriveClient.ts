import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";

const DEFAULT_PIPEDRIVE_BASE = "https://api.pipedrive.com/v1";

// ✅ Resolve user ID from email
async function resolveUserId(userId: string) {
  if (!userId.includes("@")) return userId;
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("email", userId)
    .maybeSingle();

  if (error || !data?.id) {
    console.warn("⚠️ Could not resolve user ID for email:", userId);
    return userId;
  }

  console.log("🔑 Resolved email → user_id:", data.id);
  return data.id;
}

// ✅ Refresh access token
async function refreshPipedriveToken(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("pipedrive_tokens")
    .select("refresh_token")
    .eq("user_id", userId)
    .single();

  if (error || !data?.refresh_token)
    throw new Error("No refresh token found for user.");

  const res = await fetch("https://oauth.pipedrive.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: data.refresh_token,
      client_id: process.env.PIPEDRIVE_CLIENT_ID!,
      client_secret: process.env.PIPEDRIVE_CLIENT_SECRET!,
      redirect_uri: process.env.PIPEDRIVE_REDIRECT_URI!,
    }),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to refresh token");

  await supabaseAdmin
    .from("pipedrive_tokens")
    .update({
      access_token: json.access_token,
      refresh_token: json.refresh_token,
      expires_in: json.expires_in,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  console.log("🔄 Refreshed Pipedrive token for user:", userId);
  return json.access_token;
}

// ✅ Main Pipedrive fetch wrapper
export async function pdFetch(
  userId: string,
  endpoint: string,
  method = "GET",
  body?: any
) {
  const realUserId = await resolveUserId(userId);

  console.log("🔎 Checking pipedrive_tokens for userId:", realUserId);
  const { data, error } = await supabaseAdmin
    .from("pipedrive_tokens")
    .select("access_token")
    .eq("user_id", realUserId)
    .maybeSingle();

  if (error || !data?.access_token) {
    console.error("❌ Token not found for user:", realUserId, "| Error:", error);
    throw new Error("No Pipedrive token found.");
  }

  const token = data.access_token;
  const baseUrl = (process.env.PIPEDRIVE_BASE_URL || DEFAULT_PIPEDRIVE_BASE).replace(/\/+$/, "");
  const url = `${baseUrl}/${endpoint}`;

  console.log("🌐 Pipedrive Request →", url);

  let resp = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  // Refresh if expired
  if (resp.status === 401) {
    console.warn("⚠️ Token expired — refreshing...");
    const newToken = await refreshPipedriveToken(realUserId);
    resp = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${newToken}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  const json = await resp.json();
  if (!resp.ok || json?.error) {
    console.error("🚨 Pipedrive API error:", json);
    throw new Error(json?.error || json?.message || `Pipedrive error (${resp.status})`);
  }

  return json?.data ?? json ?? {};
}

// ------------------------------------------------------
// 🧭 Service Routing Logic (Fixed Version)
// ------------------------------------------------------

export type ServiceType =
  | "tasks"
  | "calendar"
  | "drive"
  | "gmail"
  | "docs"
  | "sheets"
  | "salesforce"
  | "pipedrive"
  | "general";

export type ActionType =
  | "read"
  | "get"
  | "fetch"
  | "show"
  | "list"
  | "search"
  | "find"
  | "create"
  | "add"
  | "new"
  | "make"
  | "schedule"
  | "update"
  | "edit"
  | "modify"
  | "change"
  | "delete"
  | "remove"
  | "cancel"
  | "trash";

export interface RouteDecision {
  service: ServiceType;
  action: ActionType;
  confidence: "high" | "medium" | "low";
  extracted_data?: Record<string, string>;
}

export async function determineServiceRoute(
  userPrompt: string,
  conversationContext?: string
): Promise<RouteDecision> {
  try {
    const contextInfo = conversationContext
      ? `\n\nCONTEXT:\n${conversationContext.slice(-400)}`
      : "";
    const lower = userPrompt.toLowerCase();

    // ✅ Strong detection for Pipedrive related queries
    if (/\bpipedrive\b|\bdeal\b|\bcontact\b|\bactivity\b|\bcrm\b/i.test(lower)) {
      console.log("🔍 [Router] Detected Pipedrive keywords in:", lower);

      let action: ActionType = "read";
      if (/\bcreate\b|\badd\b|\bnew\b|\bmake\b/.test(lower)) action = "create";
      if (/\bupdate\b|\bedit\b|\bchange\b|\bmodify\b/.test(lower)) action = "update";
      if (/\bdelete\b|\bremove\b|\btrash\b|\bcancel\b/.test(lower)) action = "delete";
      if (/\bfind\b|\bsearch\b|\bfetch\b|\bget\b|\blist\b/.test(lower)) action = "read";

      return { service: "pipedrive", action, confidence: "high" };
    }

    // ✅ Google Docs detection
    if (/\bgoogle doc\b|\bnew doc\b|\bdocument\b/.test(lower)) {
      let action: ActionType = "create";
      if (/\bupdate\b|\bedit\b|\bmodify\b|\bchange\b/.test(lower)) action = "update";
      if (/\bdelete\b|\bremove\b|\btrash\b/.test(lower)) action = "delete";
      if (/\bshow\b|\blist\b|\bsearch\b|\bfind\b/.test(lower)) action = "read";
      return { service: "docs", action, confidence: "high" };
    }

    // ✅ Google Sheets detection
    if (/\bgoogle sheet\b|\bspreadsheet\b|\bexcel\b|\bsheet\b/.test(lower)) {
      let action: ActionType = "create";
      if (/\bupdate\b|\bedit\b|\bmodify\b|\bchange\b/.test(lower)) action = "update";
      if (/\bdelete\b|\bremove\b|\btrash\b/.test(lower)) action = "delete";
      if (/\bshow\b|\blist\b|\bsearch\b|\bfind\b/.test(lower)) action = "read";
      return { service: "sheets", action, confidence: "high" };
    }

    // ✅ Google Calendar detection
    if (/\bcalendar\b|\bmeeting\b|\bevent\b|\bschedule\b/.test(lower)) {
      let action: ActionType = "read";
      if (/\bcreate\b|\badd\b|\bmake\b|\bschedule\b/.test(lower)) action = "create";
      if (/\bupdate\b|\bedit\b|\bmodify\b|\bchange\b|\breschedule\b/.test(lower))
        action = "update";
      if (/\bdelete\b|\bremove\b|\bcancel\b/.test(lower)) action = "delete";
      if (/\bshow\b|\blist\b|\bupcoming\b|\bview\b/.test(lower)) action = "read";
      return { service: "calendar", action, confidence: "high" };
    }

    // 🧠 Fallback LLM router
    const routingPrompt = `
Analyze this user request and classify it into a service and an action.
Return only valid JSON in this format:
{
  "service": "pipedrive" | "salesforce" | "gmail" | "calendar" | "drive" | "tasks" | "docs" | "sheets" | "general",
  "action": "read" | "create" | "update" | "delete",
  "confidence": "high" | "medium" | "low"
}

USER: "${userPrompt}"${contextInfo}
`.trim();

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY!}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: routingPrompt }],
        max_tokens: 120,
        temperature: 0.1,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    const data = await response.json();
    const rawContent = data.choices?.[0]?.message?.content || "{}";
    const result = JSON.parse(rawContent) as RouteDecision;

    return {
      service: result.service || "general",
      action: result.action || "read",
      confidence: result.confidence || "medium",
      extracted_data: result.extracted_data,
    };
  } catch (error) {
    console.error("[determineServiceRoute] Error:", error);
    return { service: "general", action: "read", confidence: "low" };
  }
}
