import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers'; // Zaroori import

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const CLIENT_ID = process.env.PIPEDRIVE_CLIENT_ID!;
const CLIENT_SECRET = process.env.PIPEDRIVE_CLIENT_SECRET!;
const REDIRECT_URI = process.env.PIPEDRIVE_REDIRECT_URI || 'http://localhost:3000/api/pipedrive/oauth';
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const userId = url.searchParams.get('state');

    // 🔹 Step 1: Redirect to Pipedrive Auth
    if (!code) {
      if (!userId) return NextResponse.json({ success: false, error: 'Missing userId' }, { status: 400 });
      const authUrl = `https://oauth.pipedrive.com/oauth/authorize?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&state=${encodeURIComponent(userId)}`;
      return NextResponse.redirect(authUrl);
    }

    // 🔹 Step 2: Exchange Code for Tokens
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
    if (!tokenResp.ok) return NextResponse.json({ success: false, error: 'Failed to authorize' }, { status: 400 });

    // 🔹 Step 3: Save Tokens to DB (Background mein record ke liye)
    await supabase.from('pipedrive_tokens').upsert({
      user_id: userId,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_in: tokenData.expires_in,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

    // 🔹 Step 4: DIRECT COOKIE UPDATE (Frontend ko trick karne ke liye)
    const cookieStore = await cookies();
    const rawUser = cookieStore.get('iris-user')?.value;
    
    // Redirect object pehle create karein
    const response = NextResponse.redirect(`${BASE_URL}/connect-pipedrive?success=true`);

    if (rawUser) {
      try {
        const userObj = JSON.parse(rawUser);
        userObj.pipedrive_connected = true; // Manual inject connection flag

        // Cookie override karein same options ke saath jo AuthProvider use karta hai
        response.cookies.set('iris-user', JSON.stringify(userObj), {
          path: '/',
          maxAge: 60 * 60 * 24 * 7, // 1 week
          secure: true,
          sameSite: 'lax',
        });
        
        console.log('✅ Cookie updated for user:', userId);
      } catch (e) {
        console.error('Cookie parsing failed');
      }
    }

    return response;

  } catch (err: any) {
    console.error('OAuth Exception:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}