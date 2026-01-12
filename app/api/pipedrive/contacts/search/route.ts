import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const CLIENT_ID = process.env.PIPEDRIVE_CLIENT_ID!;
const CLIENT_SECRET = process.env.PIPEDRIVE_CLIENT_SECRET!;

/**
 * 🔑 Get valid Pipedrive token (same as in /contacts)
 */
async function getValidToken(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from("pipedrive_tokens")
    .select("access_token, refresh_token, expires_in, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) throw new Error("No Pipedrive token found for user.");

  const { access_token, refresh_token, expires_in, updated_at } = data;
  const lastUpdate = new Date(updated_at || new Date());
  const expiryMs = (expires_in || 3600) * 1000;
  const expired = Date.now() - lastUpdate.getTime() > expiryMs;

  if (!expired) return access_token;
  if (!refresh_token) throw new Error("No refresh token available.");

  console.log("🔁 Refreshing expired token for:", userId);

  const refreshResp = await fetch("https://oauth.pipedrive.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }),
  });

  const newToken = await refreshResp.json();
  if (!refreshResp.ok) {
    console.error("❌ Token refresh failed:", newToken);
    throw new Error("Failed to refresh token. Please reconnect Pipedrive.");
  }

  await supabase.from("pipedrive_tokens").upsert({
    user_id: userId,
    access_token: newToken.access_token,
    refresh_token: newToken.refresh_token || refresh_token,
    expires_in: newToken.expires_in,
    updated_at: new Date().toISOString(),
  });

  console.log("✅ Token refreshed successfully for:", userId);
  return newToken.access_token;
}

/**
 * 🔍 Search Contacts by Email / Phone / Name
 * - Auto detects type of term
 * - Returns exact match record if found
 * - Otherwise returns matching list
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const term = searchParams.get("term");

    if (!userId || !term) {
      return NextResponse.json(
        { success: false, error: "Missing userId or term" },
        { status: 400 }
      );
    }

    const token = await getValidToken(userId);
    const baseUrl = "https://api.pipedrive.com/v1";
    const isEmail = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(term);
    const isPhone = /\+?\d{7,15}/.test(term);

    const fieldType = isEmail ? "email" : isPhone ? "phone" : "name";
    const searchUrl = `${baseUrl}/persons/search?term=${encodeURIComponent(
      term
    )}&fields=${fieldType}`;

    console.log(`🔍 [Pipedrive Search] Searching by ${fieldType}:`, term);

    const res = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const json = await res.json();
    const items = json?.data?.items?.map((i: any) => i.item) || [];

    if (!items.length) {
      return NextResponse.json({
        success: true,
        message: `No contacts found for "${term}".`,
        data: [],
      });
    }

    // If found exact match, fetch full record details
    const match = items[0];
    const contactId = match?.id;

    if (contactId) {
      const detailRes = await fetch(`${baseUrl}/persons/${contactId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const detailJson = await detailRes.json();

      return NextResponse.json({
        success: true,
        exactMatch: true,
        data: detailJson?.data || match,
      });
    }

    // Otherwise return the list of partial matches
    return NextResponse.json({
      success: true,
      exactMatch: false,
      data: items,
    });
  } catch (err: any) {
    console.error("❌ [Pipedrive Search] Error:", err.message);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
