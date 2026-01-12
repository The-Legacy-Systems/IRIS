import { UserUpdate } from '@/types-interfaces/user';
import { exchangeCodeForTokens, fetchGoogleUserInfo } from './service';
import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';


export async function handleGoogleOAuthCallback(
  code: string,
  service?: string | null
) {
 
  const tokenData = await exchangeCodeForTokens(code);
  if (!tokenData?.access_token) {
    throw new Error('[Google OAuth]  Token exchange failed: no access token');
  }

  
  const userInfo = await fetchGoogleUserInfo(tokenData.access_token);
  if (!userInfo?.email) {
    throw new Error('[Google OAuth]  Failed to fetch user info');
  }

  
  const userUpdate: UserUpdate = {
    google_id: userInfo.id,
    email: userInfo.email,
    name: userInfo.name,
    picture: userInfo.picture,
    access_token: tokenData.access_token,
    refresh_token: tokenData.refresh_token,
    expires_in: tokenData.expires_in,
    drive_connected: false,
    calendar_connected: false,
    gmail_connected: false,
  };


  if (!service) {
    userUpdate.drive_connected = true;
    userUpdate.calendar_connected = true;
    userUpdate.gmail_connected = true;
  } else {
    if (service === 'drive') userUpdate.drive_connected = true;
    if (service === 'calendar') userUpdate.calendar_connected = true;
    if (service === 'gmail') userUpdate.gmail_connected = true;
  }

  
  const { data: upsertedUser, error: upsertError } = await supabaseAdmin
    .from('google_users')
    .upsert(userUpdate, { onConflict: 'email' })
    .select()
    .single();

  if (upsertError) {
    const msg = upsertError.message || 'Unknown Supabase error';
    console.error('[Supabase Error]  Failed to upsert google_users:', msg);
    throw new Error('Failed to save user: ' + msg);
  }

  console.log(`[Google OAuth]  User synced: ${userInfo.email}`);

 
  return {
    user: userInfo,
    tokens: tokenData,
    supabaseData: [upsertedUser],
  };
}
