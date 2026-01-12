import { NextResponse } from "next/server";
import { google } from "googleapis";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const irisUserRaw = cookieStore.get("iris-user")?.value;

    let user_id: string | null = null;
    let email: string | null = null;

    
    if (irisUserRaw) {
      try {
        const parsed = JSON.parse(irisUserRaw);
        user_id = parsed.id ?? null;
        email = parsed.email ?? null;
      } catch {
        if (irisUserRaw.includes("@")) email = irisUserRaw;
      }
    }

    
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID!,
      process.env.GOOGLE_CLIENT_SECRET!,
      process.env.GOOGLE_REDIRECT_URI!
    );

    
    const scopes = [
      "openid",
      "email",
      "profile",
      "https://www.googleapis.com/auth/drive",
      "https://www.googleapis.com/auth/drive.file",
      "https://www.googleapis.com/auth/drive.readonly",
      "https://www.googleapis.com/auth/spreadsheets",
      "https://www.googleapis.com/auth/documents",
      "https://www.googleapis.com/auth/calendar",
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/userinfo.profile",
      "https://www.googleapis.com/auth/calendar.readonly",

    ];


    const statePayload = encodeURIComponent(
      JSON.stringify({ id: user_id, email })
    );

   
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent", 
      scope: scopes,
      include_granted_scopes: true,
      state: statePayload,
    });

    console.log(" Redirecting user to Google OAuth Consent...");
    console.log(" User:", email ?? "Unknown");
    console.log(" Redirect URI:", process.env.GOOGLE_REDIRECT_URI);

    return NextResponse.redirect(authUrl);
  } catch (err: any) {
    console.error(" [OAuth Start] Error:", err);
    return NextResponse.json(
      { success: false, message: err.message || "OAuth initialization failed" },
      { status: 500 }
    );
  }
}
