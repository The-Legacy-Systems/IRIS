import { NextRequest, NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';
import { cookies } from "next/headers";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET() {
  try {
    const store = await cookies();
    const raw = store.get("iris-user")?.value;
    if (!raw) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const userObj = JSON.parse(raw);
    const userId = userObj.id; // Google Auth ID

    // ✅ Fix: user_id use karein aur maybeSingle use karein taake crash na ho
    const { data, error: dbError } = await supabase
      .from("agent_users")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (dbError) throw dbError;

    // Agar data nahi hai to empty object bhej dein bajaye error ke
    return NextResponse.json(data || { user_id: userId });
    
  } catch (err: any) {
    console.error("GET Profile Error:", err.message); // Fix: use err.message
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const store = await cookies();
    const raw = store.get("iris-user")?.value;
    if (!raw) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id: userId } = JSON.parse(raw);
    const body = await req.json();
    console.log(body)

    const payload: any = {};
    if (body.name) payload.name = body.name;
    if (body.email) payload.email = body.email;
    if (body.agent_name) payload.agent_name = body.agent_name;
    
    // ✅ Add connection flags if you want them to sync here too
    if (body.pipedrive_connected !== undefined) {
      payload.pipedrive_connected = body.pipedrive_connected;
    }

    // Use upsert: Ye khud hi check kar lega ke insert karna hai ya update
    const { data, error: upsertError } = await supabase
      .from("agent_users")
      .upsert({
        user_id: userId,
        ...payload
      }, { onConflict: 'user_id' })
      .select();

    if (upsertError) throw upsertError;

    return NextResponse.json({
      success: true,
      data: data?.[0] ?? null,
    });
  } catch (err: any) {
    console.error("PUT Profile Error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}