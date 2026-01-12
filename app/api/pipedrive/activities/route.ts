// src/app/api/pipedrive/activities/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { sendNotification } from '../../../lib/notify';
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


async function getValidToken(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from('pipedrive_tokens')
    .select('access_token, refresh_token, expires_in, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) throw new Error('No Pipedrive token found for user.');

  const { access_token, refresh_token, expires_in, updated_at } = data;
  const lastUpdate = new Date(updated_at || new Date());
  const expiryMs = (expires_in || 3600) * 1000;
  const expired = Date.now() - lastUpdate.getTime() > expiryMs;

  if (!expired) return access_token;
  if (!refresh_token) throw new Error('No refresh token available.');

  console.log(' Refreshing expired token for', userId);

  const refreshResp = await fetch('https://oauth.pipedrive.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }),
  });

  const newToken = await refreshResp.json();
  if (!refreshResp.ok) {
    console.error(' Token refresh failed:', newToken);
    throw new Error('Failed to refresh token. Please reconnect Pipedrive.');
  }

  await supabase.from('pipedrive_tokens').upsert({
    user_id: userId,
    access_token: newToken.access_token,
    refresh_token: newToken.refresh_token || refresh_token,
    expires_in: newToken.expires_in,
    updated_at: new Date().toISOString(),
  });

  console.log(' Token refreshed for', userId);
  return newToken.access_token;
}


async function pdFetch(userId: string, endpoint: string, method = 'GET', body?: any) {
  const token = await getValidToken(userId);

  const resp = await fetch(`https://api.pipedrive.com/v1/${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await resp.json().catch(() => ({}));

  if (!resp.ok) {
    console.error(` Pipedrive API [${endpoint}] Error:`, json);
    throw new Error(json?.error || json?.message || `Pipedrive API failed (${resp.status})`);
  }

  return json?.data ?? json;
}


async function getPipedriveUserEmail(userId: string): Promise<string> {
  try {
    const token = await getValidToken(userId);
    const res = await fetch(`https://api.pipedrive.com/v1/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    return json?.data?.email || 'unknown@iris.ai';
  } catch (e) {
    console.warn(' Failed to fetch Pipedrive user email:', e);

    const { data } = await supabase
      .from('pipedrive_tokens')
      .select('user_email')
      .eq('user_id', userId)
      .maybeSingle();
    return data?.user_email || 'unknown@iris.ai';
  }
}


export async function GET(req: Request) {
  try {
    const userId = await getUserIdFromCookies();
        console.log("🍪 userId from cookie:", userId);
    
        if (!userId) {
          return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
        }

    console.log(' [GET /activities] Fetching for user:', userId);

    const data = await pdFetch(userId, 'activities');
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error(' [GET /activities] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { ...activity } = body;

    const userId = await getUserIdFromCookies();
        console.log("🍪 userId from cookie:", userId);
    
        if (!userId) {
          return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
        }
    console.log(' [POST /activities] Creating activity:', activity.subject);

    
    const data = await pdFetch(userId, 'activities', 'POST', activity);

    
    const user_email = await getPipedriveUserEmail(userId);
    console.log(' [POST /activities] Notifying:', user_email);

    await sendNotification({
      user_email,
      title: ' New Pipedrive Activity Created',
      message: `New activity "${activity.subject}" scheduled for ${
        activity.due_date || 'unspecified date'
      }.`,
      source: 'pipedrive',
      priority: 'info',
      meta: {
        activityId: data?.id,
        subject: activity.subject,
        dueDate: activity.due_date,
        dealId: activity.deal_id,
        type: activity.type,
      },
    });

    console.log(` Notification sent for new activity: ${activity.subject}`);
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error(' [POST /activities] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const {  id, ...update } = body;

    const userId = await getUserIdFromCookies();
        console.log("🍪 userId from cookie:", userId);
    
        if (!userId) {
          return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
        }
    console.log(' [PUT /activities] Updating activity:', id);

    const data = await pdFetch(userId, `activities/${id}`, 'PUT', update);
    const user_email = await getPipedriveUserEmail(userId);

    await sendNotification({
      user_email,
      title: ' Pipedrive Activity Updated',
      message: `Activity "${data?.subject || 'Untitled'}" has been updated.`,
      source: 'pipedrive',
      priority: 'info',
      meta: { id, changes: update },
    });

    console.log(' Notification sent for updated activity.');
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error(' [PUT /activities] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


export async function DELETE(req: Request) {
  try {
    const userId = await getUserIdFromCookies();
    console.log("🍪 userId from cookie:", userId);

    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    // Get ID from request body instead of URL
    const body = await req.json();
    const id = body.id;

    if (!id) {
      return NextResponse.json({ success: false, error: "Missing activity ID" }, { status: 400 });
    }

    console.log("[DELETE /activities] Deleting activity:", id);

    const data = await pdFetch(userId, `activities/${id}`, "DELETE");
    const user_email = await getPipedriveUserEmail(userId);

    await sendNotification({
      user_email,
      title: "Pipedrive Activity Deleted",
      message: `Activity ID ${id} has been deleted.`,
      source: "pipedrive",
      priority: "warning",
      meta: { id },
    });

    console.log("Notification sent for deleted activity.");
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error("[DELETE /activities] Error:", err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
