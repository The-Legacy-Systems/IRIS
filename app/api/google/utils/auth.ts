import { google } from 'googleapis';
import type { OAuth2Client } from 'google-auth-library';
import { supabase } from '../../../lib/supabaseClient';
import { cookies } from 'next/headers';


export async function requireUserEmailFromCookie(): Promise<string> {
  const store = await cookies(); 
  const raw = store.get('iris-user')?.value;
  console.log(raw)
  if (!raw) throw new Error('Not signed in. Missing iris-user cookie.');

  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.email) throw new Error('Invalid iris-user cookie');
    return parsed.email as string;
  } catch {
    if (raw.includes('@')) return raw; // fallback plain email
    throw new Error('Invalid iris-user cookie payload');
  }
}


export async function getCredByEmail(email: string) {
  const { data, error } = await supabase
    .from("google_credentials")
    .select("*")
    .eq("email", email);

  if (error) {
    console.error(" Error fetching credentials:", error);
    return null;
  }

  if (!data || data.length === 0) {
    console.warn(" No google_credentials found for", email);
    return null;
  }


  const creds =
    data.length > 1
      ? data.sort(
        (a, b) =>
          new Date(b.updated_at || 0).getTime() -
          new Date(a.updated_at || 0).getTime()
      )[0]
      : data[0];

 
  const expiryMs = creds.expiry ? new Date(creds.expiry).getTime() : 0;
  const expiringSoon = expiryMs && expiryMs - Date.now() < 60000;
  const expired = !creds.expiry || expiryMs < Date.now();

  if (expired || expiringSoon) {
    console.log(" Refreshing expired Google token for", email);

    try {
      const oauth2 = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_REDIRECT_URI
      );
      if (!creds.refresh_token) {
        console.error(" Missing refresh_token for", email);
        throw new Error("Missing refresh token — user must reconnect Google.");
      }


      oauth2.setCredentials({
        refresh_token: creds.refresh_token ?? undefined,
      });

      const { credentials } = await oauth2.refreshAccessToken();

      await supabase
        .from("google_credentials")
        .update({
          access_token: credentials.access_token ?? null,
          expiry: credentials.expiry_date
            ? new Date(credentials.expiry_date).toISOString()
            : null,
          updated_at: new Date().toISOString(),
        })
        .eq("email", email);

      console.log(" Token refreshed successfully for", email);

      return {
        ...creds,
        access_token: credentials.access_token,
        expiry: credentials.expiry_date
          ? new Date(credentials.expiry_date).toISOString()
          : null,
      };
    } catch (err: any) {
      console.error(" Failed to refresh Google token:", err.message);
      return null;
    }
  }

  return creds;
}


export function createOAuthClient(): OAuth2Client {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}


export async function getAuthedClientForEmail(
  email: string
): Promise<OAuth2Client> {
  const cred = await getCredByEmail(email);
  if (!cred)
    throw new Error(
      'No Google credentials found for this user. Please reconnect Google.'
    );

  const oauth2 = createOAuthClient();
  oauth2.setCredentials({
    access_token: cred.access_token ?? undefined,
    refresh_token: cred.refresh_token ?? undefined,
    expiry_date: cred.expiry ? new Date(cred.expiry).getTime() : undefined,
  });

  
  const expired = !cred.expiry || new Date(cred.expiry).getTime() < Date.now();
  if (expired) {
    console.log(' Refreshing expired Google token for', email);
    const { credentials } = await oauth2.refreshAccessToken();

   
    await supabase
      .from('google_credentials')
      .update({
        access_token: credentials.access_token ?? null,
        expiry: credentials.expiry_date
          ? new Date(credentials.expiry_date).toISOString()
          : null,
        updated_at: new Date().toISOString(),
      })
      .eq('email', email);

   
    await supabase
      .from('google_users')
      .update({
        access_token: credentials.access_token ?? null,
        expires_in: credentials.expiry_date
          ? Math.max(
            0,
            Math.floor((credentials.expiry_date - Date.now()) / 1000)
          )
          : null,
        updated_at: new Date().toISOString(),
      })
      .eq('email', email);

    oauth2.setCredentials(credentials);
  }

  return oauth2;
}


export function mapGoogleError(e: any) {
  const code = e?.code || e?.response?.status || 500;
  const reason =
    e?.errors?.[0]?.reason || e?.response?.data?.error?.errors?.[0]?.reason;
  const message =
    e?.message || e?.response?.data?.error?.message || 'Google API error';

  if (code === 401)
    return {
      status: 401,
      message: 'Google auth expired or invalid. Please reconnect.',
    };
  if (
    code === 403 &&
    (reason === 'rateLimitExceeded' || reason === 'userRateLimitExceeded')
  )
    return { status: 429, message: 'Rate limit exceeded. Please retry shortly.' };
  if (code === 429)
    return { status: 429, message: 'Too many requests to Google. Slow down and retry.' };
  return { status: code, message };
}

import { sendNotification } from '../../../lib/notify';
import { Console } from 'console';

export async function ensureValidAccessToken(userEmail: string) {
  const cred = await getCredByEmail(userEmail);
  if (!cred)
    throw new Error(`No Google credentials found for ${userEmail}. Please reconnect.`);

  const oauth2 = createOAuthClient();
  oauth2.setCredentials({
    access_token: cred.access_token ?? undefined,
    refresh_token: cred.refresh_token ?? undefined,
    expiry_date: cred.expiry ? new Date(cred.expiry).getTime() : undefined,
  });

  
  const expiryMs = cred.expiry ? new Date(cred.expiry).getTime() : 0;
  const expiringSoon = expiryMs && expiryMs - Date.now() < 60000;
  const expired = !cred.expiry || expiryMs < Date.now();

  if (expired || expiringSoon) {
    console.log(' Refreshing Google token for', userEmail);

    try {
      const { credentials } = await oauth2.refreshAccessToken();

      await supabase
        .from('google_credentials')
        .update({
          access_token: credentials.access_token ?? null,
          expiry: credentials.expiry_date
            ? new Date(credentials.expiry_date).toISOString()
            : null,
          updated_at: new Date().toISOString(),
        })
        .eq('email', userEmail);

      console.log(' Token refreshed successfully');

   
      await sendNotification({
        user_email: userEmail,
        title: ' Google Token Refreshed',
        message: 'Your Google account token has been refreshed successfully.',
        source: 'google',
        priority: 'info',
      });

      return credentials;
    } catch (err: any) {
      console.error(' Failed to refresh token:', err.message);

     
      await sendNotification({
        user_email: userEmail,
        title: ' Google Token Expired',
        message:
          'Your Google account session has expired. Please reconnect in Settings.',
        source: 'google',
        priority: 'warning',
      });

      
      await supabase
        .from('google_credentials')
        .delete()
        .eq('email', userEmail);

      throw new Error('Token expired. User must reconnect.');
    }
  }

  return {
    access_token: cred.access_token,
    refresh_token: cred.refresh_token,
    expiry_date: cred.expiry ? new Date(cred.expiry).getTime() : undefined,
  };
}
