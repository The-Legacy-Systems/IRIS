import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state') || ''; // user email

  if (!code) return NextResponse.json({ success: false, message: 'No code' }, { status: 400 });

  const resp = await fetch('https://oauth.pipedrive.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.PIPEDRIVE_REDIRECT_URI!,
      client_id: process.env.PIPEDRIVE_CLIENT_ID!,
      client_secret: process.env.PIPEDRIVE_CLIENT_SECRET!
    })
  });

  const data = await resp.json();
  if (!resp.ok) return NextResponse.json({ success: false, message: data?.error || 'OAuth exchange failed' }, { status: 400 });

  await supabase.from('pipedrive_tokens').upsert({
    user_id: state,
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: new Date(Date.now() + (data.expires_in || 3600) * 1000).toISOString()
  });

  // Optional: mark cookie user as pipedrive_connected=true elsewhere
  return NextResponse.redirect('/settings?connected=pipedrive');
}
