// src/app/api/auth/google/service.ts


export async function exchangeCodeForTokens(code: string) {
  try {
    const body = new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
      grant_type: 'authorization_code',
    });

    console.log('==============================');
    console.log('[Google OAuth] Exchanging code for tokens...');
    console.log('Redirect URI:', process.env.GOOGLE_REDIRECT_URI);
    console.log('Client ID:', process.env.GOOGLE_CLIENT_ID?.slice(0, 15) + '...');
    console.log('==============================');

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });

   
    const rawText = await tokenResponse.text();
    let tokenData: any;

    try {
      tokenData = JSON.parse(rawText);
    } catch {
      console.error('[Google OAuth] Non-JSON token response:', rawText);
      throw new Error('Invalid JSON response from Google OAuth token API.');
    }

   
    if (!tokenResponse.ok || tokenData.error) {
      console.error('[Google OAuth] Token exchange failed:', tokenData);
      throw new Error(tokenData.error_description || tokenData.error || 'Token exchange failed.');
    }

    console.log('[Google OAuth]  Token data received successfully.');
    return tokenData;
  } catch (err: any) {
    console.error('[Google OAuth]  Token exchange error:', err.message);
    throw err;
  }
}


export async function fetchGoogleUserInfo(accessToken: string) {
  try {
    console.log('[Google OAuth] Fetching user profile info...');

    const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Google OAuth]  Failed to fetch user info:', response.status, errorText);
      throw new Error(`Failed to fetch user info: ${response.statusText}`);
    }

    const userInfo = await response.json();
    console.log('[Google OAuth]  User info fetched successfully:', userInfo.email);
    return userInfo;
  } catch (err: any) {
    console.error('[Google OAuth]  Error fetching user info:', err.message);
    throw err;
  }
}
