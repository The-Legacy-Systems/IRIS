import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { google } from "googleapis";
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";
import { randomUUID } from "crypto";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "Missing OAuth code" }, { status: 400 });
  }

  try {
   
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

   
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    
    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const { data: profile } = await oauth2.userinfo.get();

    if (!profile.email) throw new Error("Google profile has no email.");

    const email = profile.email;
    const name = profile.name || "Unknown User";
    const picture = profile.picture || "";

    console.log(" Google profile received:", { email, name, picture });

    
    let user_id = randomUUID();
    const { data: existingUser } = await supabaseAdmin
      .from("google_credentials")
      .select("user_id")
      .eq("email", email)
      .maybeSingle();

    if (existingUser?.user_id) {
      user_id = existingUser.user_id;
      console.log(" Reusing existing user_id for:", email);
    } else {
      console.log(" Creating new user_id for:", email);
    }

    
    await supabaseAdmin.from("google_credentials").upsert({
      user_id,
      email,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || null,
      scope: tokens.scope,
      token_type: tokens.token_type,
      expiry: new Date(tokens.expiry_date || Date.now() + 3600 * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    });

    
    await supabaseAdmin.from("google_users").upsert({
      user_id,
      email,
      name,
      picture,
      google_id: profile.id,
      drive_connected: true,
      gmail_connected: true,
      calendar_connected: true,
      updated_at: new Date().toISOString(),
    });

   
    const cookiePayload = {
      id: user_id,
      email,
      name,
      picture,
      drive_connected: true,
      calendar_connected: true,
      gmail_connected: true,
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

    console.log(" Cookie successfully set:", cookiePayload);

    return res;
  } catch (err: any) {
    console.error(" Google OAuth Error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
