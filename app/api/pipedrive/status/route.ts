import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET() {
  try {
    const cookieStore = await cookies();
    const rawUser = cookieStore.get("iris-user")?.value;

    if (!rawUser) {
      return NextResponse.json({ connected: false }, { status: 401 });
    }

    const userObj = JSON.parse(rawUser);
    const userId = userObj.id;

    if (!userId) {
      return NextResponse.json({ connected: false }, { status: 400 });
    }

    
    const { data } = await supabase
      .from("pipedrive_tokens")
      .select("expires_in, updated_at")
      .eq("user_id", userId)
      .maybeSingle();


    if (!data) {
      return NextResponse.json({ connected: false });
    }

   
    const expiryMs = (data.expires_in ?? 3600) * 1000;
    const updatedAt = new Date(data.updated_at);
    const isExpired = Date.now() - updatedAt.getTime() > expiryMs;

    if (isExpired) {
      return NextResponse.json({ connected: false, expired: true });
    }


    const response = NextResponse.json({ connected: true });

    if (!userObj.pipedrive_connected) {
      userObj.pipedrive_connected = true; 
      
      response.cookies.set("iris-user", JSON.stringify(userObj), {
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
        secure: true,
        sameSite: "lax",
      });
      console.log("Status API: Synced cookie to true for user:", userId);
    }

    return response;

  } catch (err) {
    console.error("[Pipedrive Status Error]", err);
    return NextResponse.json({ connected: false }, { status: 500 });
  }
}