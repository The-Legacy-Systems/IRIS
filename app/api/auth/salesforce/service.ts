// src\app\api\auth\salesforce\service.ts

import { SalesforceTokenData } from "../../ai/agent/types";

export async function exchangeSalesforceCodeForTokens(code: string, codeVerifier: string) {
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: process.env.SALESFORCE_CLIENT_ID!,
    client_secret: process.env.SALESFORCE_CLIENT_SECRET!,
    redirect_uri: process.env.SALESFORCE_REDIRECT_URI!,
    code_verifier: codeVerifier,
  });

  const response = await fetch('https://login.salesforce.com/services/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error_description || 'Salesforce token exchange failed.');
  }

  return data;
}

export async function fetchSalesforceUserInfo(tokenData: SalesforceTokenData) {
  const response = await fetch(`${tokenData.id}`, {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
    },
  });

  const userInfo = await response.json();

  return {
    id: userInfo.user_id,
    name: `${userInfo.first_name} ${userInfo.last_name}`,
    email: userInfo.email,
  };
}

export async function getSalesforceAccessToken() {
  const params = new URLSearchParams();
  params.append('grant_type', 'password');
  params.append('client_id', process.env.SALESFORCE_CLIENT_ID!);
  params.append('client_secret', process.env.SALESFORCE_CLIENT_SECRET!);
  params.append('username', process.env.SF_USERNAME!);
  params.append('password', `${process.env.SF_PASSWORD!}${process.env.SF_SECURITY_TOKEN!}`);

  console.log('SF_SECURITY_TOKEN:', process.env.SF_SECURITY_TOKEN);

  const response = await fetch('https://login.salesforce.com/services/oauth2/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const data = await response.json();
  console.log("DATA: ", data)
  if (data.error) {
    throw new Error(`Salesforce Auth Error: ${data.error_description}`);
  }

  return {
    access_token: data.access_token,
    instance_url: data.instance_url,
  };
}