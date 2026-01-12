import { NextResponse } from "next/server";
import { google } from "googleapis";
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";
import { cookies } from "next/headers";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code");
    if (!code) {
      return NextResponse.json({ success: false, message: "Missing OAuth code" }, { status: 400 });
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const { data: profile } = await oauth2.userinfo.get();
    if (!profile?.email) throw new Error("Google profile missing email");

    const email = profile.email;
    const name = profile.name || "Unknown User";
    const picture = profile.picture || "";
    const google_id = profile.id || "";

    console.log(" Google profile fetched:", { email, name, google_id });

    
    const { data: userRow, error: userError } = await supabaseAdmin
      .from("google_users")
      .upsert(
        {
          google_id,
          email,
          name,
          picture,
          access_token: tokens.access_token || "placeholder_token",
          refresh_token: tokens.refresh_token || "placeholder_refresh",
          expires_in: Math.floor((tokens.expiry_date || Date.now() + 3600 * 1000) / 1000),
          drive_connected: true,
          gmail_connected: true,
          calendar_connected: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "email" }
      )
      .select()
      .single();

    if (userError) throw userError;
    const user_id = userRow.id;

    
    const { error: credError } = await supabaseAdmin
      .from("google_credentials")
      .upsert(
        {
          user_id,
          email,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || null,
          scope: tokens.scope,
          token_type: tokens.token_type,
          expiry: new Date(tokens.expiry_date || Date.now() + 3600 * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

    if (credError) throw credError;

    
    const cookiePayload = {
      id: user_id,
      email,
      name,
      picture,
      drive_connected: true,
      gmail_connected: true,
      calendar_connected: true,
      pipedrive_connected: false,
    };

    const res = NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard`
    );

    res.cookies.set("iris-user", JSON.stringify(cookiePayload), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    console.log(" OAuth success, cookie set for:", email);
    return res;
  } catch (err: any) {
    console.error(" Google OAuth Callback Error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
