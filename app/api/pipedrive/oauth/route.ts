import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const CLIENT_ID = process.env.PIPEDRIVE_CLIENT_ID!;
const CLIENT_SECRET = process.env.PIPEDRIVE_CLIENT_SECRET!;
const REDIRECT_URI =
  process.env.PIPEDRIVE_REDIRECT_URI ||
  'http://localhost:3000/api/pipedrive/oauth';
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const userId = url.searchParams.get('state'); // we store userId in state param

    // 🔹 Step 1: Redirect user to Pipedrive authorization page
    if (!code) {
      if (!userId) {
        return NextResponse.json(
          { success: false, error: 'Missing userId (state)' },
          { status: 400 }
        );
      }

      const authUrl = `https://oauth.pipedrive.com/oauth/authorize?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(
        REDIRECT_URI
      )}&response_type=code&state=${encodeURIComponent(userId)}`;

      return NextResponse.redirect(authUrl);
    }

    // 🔹 Step 2: Exchange authorization code for access + refresh tokens
    const tokenResp = await fetch('https://oauth.pipedrive.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
      }),
    });

    const tokenData = await tokenResp.json();

    if (!tokenResp.ok) {
      console.error('OAuth Error:', tokenData);
      return NextResponse.json(
        { success: false, error: tokenData.error || 'Failed to authorize Pipedrive' },
        { status: 400 }
      );
    }

    // 🔹 Step 3: Save or update tokens in Supabase
    const { error } = await supabase.from('pipedrive_tokens').upsert(
      {
        user_id: userId,
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
        expires_in: tokenData.expires_in,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (error) {
      console.error(' Supabase Upsert Error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    console.log(' Saved Pipedrive token for user:', userId);

    
    return NextResponse.redirect(`${BASE_URL}/pipelines`);
  } catch (err: any) {
    console.error('OAuth Exception:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
