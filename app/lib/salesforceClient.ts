// src/lib/salesforceClient.ts
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";

export interface SalesforceAuth {
  access_token: string;
  instance_url: string;
  token_type?: string;
  refresh_token?: string;
}

/**
 * Ensures we have a valid Salesforce token for this user.
 * You should already have salesforce_credentials table:
 *   email | access_token | instance_url | refresh_token | expiry
 */
export async function ensureSalesforceAuth(userId: string): Promise<SalesforceAuth> {
  const { data, error } = await supabaseAdmin
    .from("salesforce_credentials")
    .select("access_token, instance_url, refresh_token, expiry")
    .eq("email", userId)
    .single();

  if (error || !data) throw new Error("No Salesforce credentials found for user");

  const now = Date.now();
  const expiry = new Date(data.expiry).getTime();

  // Optional: refresh token if expired
  if (expiry && now > expiry - 60000) {
    console.log("[Salesforce] Token expired or near expiry. Refresh logic needed here.");
    // 🔹 For now, assume token is still valid
  }

  return {
    access_token: data.access_token,
    instance_url: data.instance_url,
    refresh_token: data.refresh_token,
  };
}

/**
 * Generic Salesforce REST API caller
 * @param userId user email (key in Supabase)
 * @param endpoint relative path, e.g. "query/?q=SELECT+Id,Name+FROM+Lead"
 * @param method GET / POST / DELETE
 * @param body optional payload for POST/PUT
 */
export async function sfFetch(
  userId: string,
  endpoint: string,
  method: "GET" | "POST" | "DELETE" = "GET",
  body?: any
) {
  try {
    const creds = await ensureSalesforceAuth(userId);

    const url = `${creds.instance_url}/services/data/v59.0/${endpoint.replace(
      /^\/+/,
      ""
    )}`;

    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${creds.access_token}`,
        "Content-Type": "application/json",
      },
      body: method === "GET" ? undefined : JSON.stringify(body || {}),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("[Salesforce API Error]", res.status, errText);
      throw new Error(`Salesforce API error: ${res.status}`);
    }

    return await res.json();
  } catch (err: any) {
    console.error("[Salesforce Fetch Error]", err);
    throw new Error(err.message || "Failed to fetch from Salesforce API");
  }
}
