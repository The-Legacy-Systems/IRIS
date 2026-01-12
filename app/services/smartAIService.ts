// src/services/smartAIService.ts

import type { Message } from "../types-interfaces/openai";
import { callOpenAi } from "./openaiService";
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";


async function callAgentAPI(body: any) {
  const base =
    process.env.NEXT_PUBLIC_BASE_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

  const res = await fetch(`${base}/api/ai/agent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok)
    throw new Error(`Agent API failed: ${res.status} ${res.statusText}`);
  return res.json();
}


async function refreshGoogleToken(userId: string) {
  try {
    const { data: creds } = await supabaseAdmin
      .from("google_credentials")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (!creds?.refresh_token) return false;

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        refresh_token: creds.refresh_token,
        grant_type: "refresh_token",
      }),
    });

    const json = await res.json();
    if (!json.access_token) return false;

    await supabaseAdmin
      .from("google_credentials")
      .update({
        access_token: json.access_token,
        expires_at: Math.floor(Date.now() / 1000) + json.expires_in,
      })
      .eq("user_id", userId);

    console.log(" [Google] Access token refreshed for:", userId);
    return true;
  } catch (err) {
    console.error(" [Google] Refresh failed:", err);
    return false;
  }
}


async function refreshSalesforceToken(userId: string) {
  try {
    const { data: creds } = await supabaseAdmin
      .from("salesforce_users")
      .select("*")
      .eq("email", userId)
      .single();

    if (!creds?.refresh_token) return false;

    const res = await fetch("https://login.salesforce.com/services/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: process.env.SALESFORCE_CLIENT_ID!,
        client_secret: process.env.SALESFORCE_CLIENT_SECRET!,
        refresh_token: creds.refresh_token,
      }),
    });

    const json = await res.json();
    if (!json.access_token) return false;

    await supabaseAdmin
      .from("salesforce_users")
      .update({
        access_token: json.access_token,
        expires_in: Math.floor(Date.now() / 1000) + json.expires_in,
      })
      .eq("email", userId);

    console.log(" [Salesforce] Access token refreshed for:", userId);
    return true;
  } catch (err) {
    console.error(" [Salesforce] Refresh failed:", err);
    return false;
  }
}


export class SmartAIService {
  private static instance: SmartAIService;

  public static getInstance(): SmartAIService {
    if (!SmartAIService.instance)
      SmartAIService.instance = new SmartAIService();
    return SmartAIService.instance;
  }


  public async processRequest(
    prompt: string,
    context: string,
    route: any,
    userId: string,
    sessionId: string
  ): Promise<{
    response: string;
    needsBackground: boolean;
    processingId?: string;
  }> {
    console.log(` [SmartAI] Processing | User: ${userId}`);

    const SYSTEM_PROMPT = `
You are IRIS Smart AI — an intelligent decision-making brain.

Your role:
Understand user intent and convert it into a structured decision object.

Rules:
- Do NOT generate human-like commands
- Do NOT explain anything
- Output ONLY valid JSON
- Think like a planner, not an executor

JSON format:
{
  "service": "gmail | pipedrive | salesforce | calendar | drive | general",
  "action": "read | create | update | delete",
  "confidence": "high | medium | low",
  "extracted_data": {}
}

If information is missing:
{
  "confidence": "low",
  "clarification": "ask a short question"
}
`.trim();


    const interpretation = await callOpenAi([
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ]);

    let decision: any;

    try {
      decision =
        typeof interpretation === "string"
          ? JSON.parse(interpretation)
          : interpretation;
    } catch {
      decision = { service: "general", confidence: "low" };
    }


    console.log(" Interpreted decision →", decision);


    const involvesIntegration =
      decision?.service &&
      ["gmail", "calendar", "drive", "pipedrive", "salesforce"].includes(
        decision.service
      );

    let agentOutput: any = decision;

    if (involvesIntegration) {
      const isSalesforce = decision.service === "salesforce";
      const isGoogle = ["gmail", "calendar", "drive"].includes(decision.service);


      // Attempt token refresh if needed
      if (isGoogle) await refreshGoogleToken(userId);
      if (isSalesforce) await refreshSalesforceToken(userId);

      try {
        const agentRes = await callAgentAPI({
          userId,
          sessionId,
          decision,
          context,
          mode: "decision",
        });

        console.log(" Agent raw result:", agentRes);
        agentOutput = agentRes?.data?.reply || agentRes?.data || agentRes;
      } catch (err) {
        console.error("[SmartAI → Agent Error]", err);
        agentOutput = "Agent execution failed or integration not authorized.";
      }
    }


    return {
      response: JSON.stringify(decision, null, 2),
      needsBackground: false,
      processingId: Date.now().toString(),
    };

  }
}
