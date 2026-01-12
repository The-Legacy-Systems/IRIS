// src\app\api\auth\salesforce\controller.ts

import { exchangeSalesforceCodeForTokens, fetchSalesforceUserInfo } from './service';
import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';

export async function handleSalesforceOAuthCallback(code: string, codeVerifier: string) {
    const tokenData = await exchangeSalesforceCodeForTokens(code, codeVerifier);
    const userInfo = await fetchSalesforceUserInfo(tokenData);

    const expiresIn = tokenData.expires_in || 7200; // Default to 2 hours if not provided
    const expiresAt = new Date(Date.now() + (expiresIn * 1000)).toISOString();
    
 

    const { data, error } = await supabaseAdmin
        .from('salesforce_users')
        .upsert(
            {
                salesforce_id: userInfo.id,
                email: userInfo.email,
                name: userInfo.name,
                access_token: tokenData.access_token,
                refresh_token: tokenData.refresh_token,
                instance_url: tokenData.instance_url,
                expires_in: expiresIn,
                expires_at: expiresAt,
            },
            { onConflict: 'salesforce_id' }
        )
        .select();

    if (error) {
        throw new Error('Failed to save Salesforce user: ' + error.message);
    }

    return {
        user: userInfo,
        tokens: tokenData,
        supabaseData: data,
    };
}
