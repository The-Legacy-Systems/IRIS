// src\app\api\auth\logout\route.ts
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const redirectURL = `${url.origin}/auth`;

  const response = NextResponse.redirect(redirectURL);
  response.cookies.set('iris-user', '', {
    path: '/',
    maxAge: 0,
  });

  return response;
}
