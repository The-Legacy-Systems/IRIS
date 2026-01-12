import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { cookies } from "next/headers";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const CLIENT_ID = process.env.PIPEDRIVE_CLIENT_ID!;
const CLIENT_SECRET = process.env.PIPEDRIVE_CLIENT_SECRET!;


async function getValidToken(userId: string): Promise<string> {
  console.log(' Checking token for user:', userId);


  let { data, error } = await supabase
    .from('pipedrive_tokens')
    .select('access_token, refresh_token, expires_in, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

 
  if (error) console.error(' Supabase query error:', error);
  if (!data) console.warn(' No token found for userId:', userId);


  if (!data) {
    const fallback = await supabase
      .from('pipedrive_tokens')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (fallback?.data) {
      console.log(' Fallback token used temporarily (debug mode)');
      data = fallback.data;
    }
  }


  if (!data) throw new Error('No Pipedrive token found for this user.');

  const { access_token, refresh_token, expires_in, updated_at } = data;
  const lastUpdate = new Date(updated_at || new Date());
  const expiryMs = (expires_in || 3600) * 1000;
  const expired = Date.now() - lastUpdate.getTime() > expiryMs;

  if (!expired) {
    console.log(' Using existing valid token for', userId);
    return access_token;
  }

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

  console.log(' Token refreshed successfully for', userId);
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


export async function GET(req: Request) {
  try {
    // 🔹 Read cookies
    const cookieStore = await cookies();
    const userCookie = cookieStore.get('iris-user'); // <-- name of your cookie
    if (!userCookie) {
      return NextResponse.json({ success: false, error: 'User not authenticated' }, { status: 401 });
    }

    const userData = JSON.parse(decodeURIComponent(userCookie.value));
    const userId = userData.id;

    console.log(' [GET /pipelines] Fetching all pipelines for user:', userId);

    const data = await pdFetch(userId, 'pipelines');
    console.log(' [GET /pipelines] Retrieved pipelines count:', data.length);

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error(' [GET /pipelines] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// Similarly, for POST / PUT / DELETE
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const cookieStore = await cookies();
    const userCookie = cookieStore.get('iris-user');
    if (!userCookie) throw new Error('User not authenticated');

    const userData = JSON.parse(decodeURIComponent(userCookie.value));
    const userId = userData.id;

    const { ...pipeline } = body;

    console.log(' [POST /pipelines] Creating pipeline:', pipeline.name);
    const data = await pdFetch(userId, 'pipelines', 'POST', pipeline);

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error(' [POST /pipelines] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { userId, id, ...update } = body;

    if (!userId || !id)
      return NextResponse.json({ success: false, error: 'Missing userId or id' }, { status: 400 });

    console.log(' [PUT /pipelines] Updating pipeline:', id);
    const data = await pdFetch(userId, `pipelines/${id}`, 'PUT', update);

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error(' [PUT /pipelines] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


export async function DELETE(req: Request) {
  try {
    const url = new URL(req.url);
    const userId = url.searchParams.get('userId');
    const id = url.searchParams.get('id');

    if (!userId || !id)
      return NextResponse.json({ success: false, error: 'Missing userId or id' }, { status: 400 });

    console.log(' [DELETE /pipelines] Deleting pipeline:', id);
    const data = await pdFetch(userId, `pipelines/${id}`, 'DELETE');

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error(' [DELETE /pipelines] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
