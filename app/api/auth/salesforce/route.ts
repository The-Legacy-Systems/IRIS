// src\app\api\auth\salesforce\route.ts

import { NextResponse } from 'next/server';
import { generateCodeChallengePair } from '../../utils/crypto';

export async function GET() {
  const { codeVerifier, codeChallenge } = generateCodeChallengePair();

  const salesforceAuthUrl = 'https://login.salesforce.com/services/oauth2/authorize';
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.SALESFORCE_CLIENT_ID!,
    redirect_uri: process.env.SALESFORCE_REDIRECT_URI!,
    scope: 'api refresh_token id web',
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  // Save codeVerifier to session/cookie (you must retrieve it in callback)
  const response = NextResponse.redirect(`${salesforceAuthUrl}?${params}`);
  response.cookies.set('sf-code-verifier', codeVerifier, {
    httpOnly: true,
    path: '/',
    maxAge: 300,
  });

  return response;
}
