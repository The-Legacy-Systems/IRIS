import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";


export async function GET() {
  let state = "";

  try {
    const cookieStore = cookies();
    const raw = (await cookieStore).get("iris-user")?.value;
    const user = raw ? JSON.parse(raw) : null;

    
    const user_id = user?.id || user?.user_id || randomUUID();
    const email = user?.email || user?.user_email || `${user_id}@temp.local`;

  
    const payload = { id: user_id, email };
    state = encodeURIComponent(JSON.stringify(payload));

    console.log(" OAuth state payload:", payload);
  } catch (err) {
    console.error(" Could not read cookies, using fallback state.");
    state = encodeURIComponent(JSON.stringify({ id: randomUUID(), email: null }));
  }

  const scopes = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",


  "https://www.googleapis.com/auth/drive",
  "https://www.googleapis.com/auth/documents",
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/tasks",
  "https://www.googleapis.com/auth/calendar",

  
  "https://www.googleapis.com/auth/gmail.modify",
];


  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  authUrl.searchParams.set("redirect_uri", process.env.GOOGLE_REDIRECT_URI!);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", scopes.join(" "));
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");
  authUrl.searchParams.set("state", state);

  return NextResponse.redirect(authUrl.toString());
}
