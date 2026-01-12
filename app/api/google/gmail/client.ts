// src/app/api/google/gmail/client.ts
import { google } from "googleapis";
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";

export async function getGmailClient(userId: string) {
  // const { data: user, error } = await supabaseAdmin
  //   .from("google_users")
  //   .select("*")
  //   .eq("id", userId)
  //   .single();

  // if (error || !user) throw new Error("User not found");

  const { data: creds, error: credError } = await supabaseAdmin
    .from("google_credentials")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (credError || !creds) throw new Error("Google account not connected");

  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  auth.setCredentials({
    access_token: creds.access_token,
    refresh_token: creds.refresh_token,
  });

  return google.gmail({ version: "v1", auth });
}
