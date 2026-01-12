import { cookies } from "next/headers";
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";

export async function getUserSession(userId?: string) {
  const cookieStore = await cookies();
  const irisUserCookie = cookieStore.get("iris-user");


  if (irisUserCookie) {
    try {
      const parsed = JSON.parse(irisUserCookie.value);
      return { source: "cookie", ...parsed };
    } catch {
      console.error(" Invalid iris-user cookie JSON");
    }
  }

  
  if (userId) {
    const { data, error } = await supabaseAdmin
      .from("google_users")
      .select("id, email, name, picture, drive_connected, gmail_connected, calendar_connected")
      .eq("id", userId)
      .single();

    if (error || !data) throw new Error("User not found in Supabase");
    return { source: "supabase", ...data };
  }

  throw new Error("User not logged in");
}
