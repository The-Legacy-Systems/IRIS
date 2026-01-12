// src/app/api/pipedrive/contacts/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { Json } from "@/app/integrations/supabase/types";


async function getUserIdFromCookies(){
  const cookieStore = await cookies();
  const userCookie = cookieStore.get('iris-user'); // <-- name of your cookie
  if (!userCookie) {
    return NextResponse.json({ success: false, error: 'User not authenticated' }, { status: 401 });
  }

  const userData = JSON.parse(decodeURIComponent(userCookie.value));
  const userId = userData.id;
  return userId;
}


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const CLIENT_ID = process.env.PIPEDRIVE_CLIENT_ID!;
const CLIENT_SECRET = process.env.PIPEDRIVE_CLIENT_SECRET!;

/**
 * 🔑 Get valid access token for Pipedrive user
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
 * 🧠 Core fetcher for Pipedrive API
 */
async function pdFetch(
  userId: string,
  endpoint: string,
  method = "GET",
  body?: any
) {
  const token = await getValidToken(userId);
  const resp = await fetch(`https://api.pipedrive.com/v1/${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    console.error(`🚨 Pipedrive API [${endpoint}] Error:`, json);
    throw new Error(json?.error || json?.message || `Pipedrive API failed (${resp.status})`);
  }

  return json?.data ?? json;
}

/**
 * 📍 GET: /api/pipedrive/contacts
 * Supports both list and search (?q=)
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get("q");

    const userId = await getUserIdFromCookies();
    console.log("🍪 userId from cookie:", userId);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const endpoint = q
      ? `persons/search?term=${encodeURIComponent(q)}&fields=name,email,phone,org_name`
      : "persons";

    const data = await pdFetch(userId, endpoint);

    let persons: any[] = [];
    if (Array.isArray(data)) persons = data;
    else if (data?.items) persons = data.items.map((i: any) => i.item);
    else if (data?.data) persons = data.data;

    return NextResponse.json({ success: true, data: persons });
  } catch (err: any) {
    console.error("❌ [GET /contacts] Error:", err.message);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}


/**
 * ➕ POST: create contact
 */
export async function POST(req: Request) {
  try {
    const userId = await getUserIdFromCookies();
    console.log("🍪 userId from cookie:", userId);

    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, email, phone, company, role } = body;

    const personPayload = {
      name,
      email: email ? [{ value: email, primary: true }] : [],
      phone: phone ? [{ value: phone, primary: true }] : [],
      job_title: role || undefined,
    };

    const data = await pdFetch(userId, "persons", "POST", personPayload);

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error("❌ [POST /contacts] Error:", err.response || err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}



/**
 * ✏️ PUT: update contact
 */
export async function PUT(req: Request) {
  try {
    const userId = await getUserIdFromCookies();
    console.log("🍪 userId from cookie:", userId);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id, ...update } = await req.json();
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Missing contact id" },
        { status: 400 }
      );
    }

    const data = await pdFetch(userId, `persons/${id}`, "PUT", update);
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error("❌ [PUT /contacts] Error:", err.message);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}


/**
 * 🗑️ DELETE: remove contact by ID
 */
export async function DELETE(req: Request) {
  try {
    const userId = await getUserIdFromCookies();
    console.log("🍪 userId from cookie:", userId);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Missing contact id" },
        { status: 400 }
      );
    }

    const data = await pdFetch(userId, `persons/${id}`, "DELETE");
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error("❌ [DELETE /contacts] Error:", err.message);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}

