import { google } from "googleapis";
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";

export async function getTasksClient(userId: string) {
  const { data: user } = await supabaseAdmin
    .from("google_users")
    .select("*")
    .eq("email", userId)
    .single();

  if (!user) throw new Error("User not found");

  const { data: creds } = await supabaseAdmin
    .from("google_credentials")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (!creds) throw new Error("Google account not connected");

  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  auth.setCredentials({
    access_token: creds.access_token,
    refresh_token: creds.refresh_token,
  });

  return google.tasks({ version: "v1", auth });
}
