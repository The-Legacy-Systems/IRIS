import { NextResponse } from 'next/server';
import { parse } from 'cookie';
import { createClient } from '@supabase/supabase-js';
import { cookies } from "next/headers";
import { Json } from "@/app/integrations/supabase/types";


async function getUserIdFromCookies(){
  const cookieStore = await cookies();
  const userCookie = cookieStore.get('iris-user'); 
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

// ------------------------------------------------------------------
// Utility: call the Pipedrive API
// ------------------------------------------------------------------
async function pdFetch(token: string, endpoint: string, method = 'GET', body?: any) {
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
    console.error(' Pipedrive API error:', json);
    throw new Error(json?.error || json?.message || `Pipedrive API failed (${resp.status})`);
  }

  return json?.data ?? json;
}

async function getValidToken(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from('pipedrive_tokens')
    .select('access_token, refresh_token, expires_in, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) throw new Error('No token found for user.');

  const { access_token, refresh_token, expires_in, updated_at } = data;
  const lastUpdate = new Date(updated_at || new Date());
  const expiryMs = (expires_in || 3600) * 1000;
  const expired = Date.now() - lastUpdate.getTime() > expiryMs;

  if (!expired) return access_token;

  // refresh token
  if (!refresh_token) throw new Error('No refresh token available.');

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
  if (!refreshResp.ok) throw new Error('Token refresh failed. Please reconnect.');

  await supabase.from('pipedrive_tokens').upsert({
    user_id: userId,
    access_token: newToken.access_token,
    refresh_token: newToken.refresh_token || refresh_token,
    expires_in: newToken.expires_in,
    updated_at: new Date().toISOString(),
  });

  return newToken.access_token;
}

// ------------------------------------------------------------------
// Helper: read userId from HTTP-only cookie
// ------------------------------------------------------------------
function getUserIdFromRequest(req: Request) {
  const cookieHeader = req.headers.get('cookie') || '';
  const cookies = parse(cookieHeader);
  const userId = cookies.userId;
  if (!userId) throw new Error('Not authenticated');
  return userId;
}

// ------------------------------------------------------------------
// API Handlers
// ------------------------------------------------------------------

import { sendNotification } from '../../../lib/notify';

export async function GET(req: Request) {
  try {
    const userId = await getUserIdFromCookies();
        console.log("🍪 userId from cookie:", userId);
    
        if (!userId) {
          return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
        }
    const token = await getValidToken(userId);
    const data = await pdFetch(token, 'deals');
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const userId = await getUserIdFromCookies();
        console.log("🍪 userId from cookie:", userId);
    
        if (!userId) {
          return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
        }
    const deal = await req.json();
    console.log(deal)
    const token = await getValidToken(userId);
    const data = await pdFetch(token, 'deals', 'POST', deal);
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 401 });
  }
}

// ------------------------------------------------------------------
// Helper: get stage name safely from Pipedrive
// ------------------------------------------------------------------
async function getStageName(token: string, stageId: number): Promise<string> {
  if (!stageId) return 'Unknown Stage';
  try {
    const resp = await fetch(`https://api.pipedrive.com/v1/stages/${stageId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await resp.json();
    return json?.data?.name || `Stage #${stageId}`;
  } catch (e) {
    console.warn('Failed to get stage name:', stageId);
    return `Stage #${stageId}`;
  }
}


export async function PUT(req: Request) {
  try {
    const { id, ...update } = await req.json();
    const userId = await getUserIdFromCookies();
        console.log("🍪 userId from cookie:", userId);
    
        if (!userId) {
          return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
        }
    if (!id) return NextResponse.json({ success: false, error: 'Missing deal id' }, { status: 400 });

    if (!userId || !id)
      return NextResponse.json(
        { success: false, error: 'Missing userId or id' },
        { status: 400 }
      );

    console.log(' Updating deal:', id);
    const token = await getValidToken(userId);


    const currentDeal = await pdFetch(token, `deals/${id}`);
    const oldStageId = currentDeal?.stage_id;
    const oldStageName = await getStageName(token, oldStageId);
    const dealTitle = currentDeal?.title || 'Untitled Deal';


    const updatedDeal = await pdFetch(token, `deals/${id}`, 'PUT', update);
    const newStageId = updatedDeal?.stage_id;
    const newStageName = await getStageName(token, newStageId);


    if (oldStageId !== newStageId) {
      console.log(
        ` Deal ${id} stage changed from "${oldStageName}" → "${newStageName}"`
      );

      await sendNotification({
        user_email: currentDeal?.owner_email || currentDeal?.creator_user_id?.email || 'unknown@iris.ai',
        title: ' Deal Stage Updated',
        message: `Deal "${dealTitle}" moved from "${oldStageName}" to "${newStageName}".`,
        source: 'pipedrive',
        priority: 'info',
        meta: {
          dealId: id,
          oldStageId,
          newStageId,
          oldStageName,
          newStageName,
          value: updatedDeal?.value,
          currency: updatedDeal?.currency,
        },
      });
    }


    if (updatedDeal?.status === 'won') {
      await sendNotification({
        user_email: currentDeal?.owner_name || 'unknown@iris.ai',
        title: ' Deal Won!',
        message: ` You won the deal "${dealTitle}".`,
        source: 'pipedrive',
        priority: 'info',
      });
    } else if (updatedDeal?.status === 'lost') {
      await sendNotification({
        user_email: currentDeal?.owner_name || 'unknown@iris.ai',
        title: ' Deal Lost',
        message: `Deal "${dealTitle}" was marked as lost.`,
        source: 'pipedrive',
        priority: 'warning',
      });
    }

    return NextResponse.json({ success: true, data: updatedDeal });
  } catch (err: any) {
    console.error(' [PUT /deals] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}



export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const userId = await getUserIdFromCookies();
    console.log("🍪 userId from cookie:", userId);

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const dealId = params.id;

    if (!dealId) {
      return NextResponse.json(
        { success: false, error: "Missing deal id" },
        { status: 400 }
      );
    }

    console.log("🗑️ Deleting deal:", dealId);

    const token = await getValidToken(userId);
    const data = await pdFetch(token, `deals/${dealId}`, "DELETE");

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error("[DELETE /deals/:id] Error:", err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}