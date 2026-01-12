import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET() {
  try {
    // 🔐 HttpOnly cookie read on SERVER
    const cookieStore = await cookies();
    const rawUser =  cookieStore.get("iris-user")?.value;

    if (!rawUser) {
      return NextResponse.json({ connected: false }, { status: 401 });
    }

    const user = JSON.parse(rawUser);
    const userId = user.id;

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
    const expired = Date.now() - updatedAt.getTime() > expiryMs;

    if (expired) {
      return NextResponse.json({ connected: false, expired: true });
    }

    return NextResponse.json({ connected: true });
  } catch (err) {
    console.error("[Pipedrive Status Error]", err);
    return NextResponse.json({ connected: false }, { status: 500 });
  }
}
