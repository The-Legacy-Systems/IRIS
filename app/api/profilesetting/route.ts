import { NextRequest, NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from "uuid";
import { cookies } from "next/headers";


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);


export async function GET() {
  try {
    const store =await cookies();
    const raw = store.get("iris-user")?.value;
    if (!raw) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = JSON.parse(raw);

    const { data, error } = await supabase
      .from("agent_users")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// 🔹 UPDATE profile (JSON)
export async function PUT(req: NextRequest) {
  try {
    const store =await cookies();
    const raw = store.get("iris-user")?.value;

    if (!raw) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: userId } = JSON.parse(raw);
    const body = await req.json();

    const payload: any = {};
    if (body.name) payload.name = body.name;
    if (body.email) payload.email = body.email;
    if (body.agentName) payload.agent_name = body.agentName;

    // 🔍 Step 1: check if record exists
    const { data: existing, error: fetchError } = await supabase
      .from("agent_users")
      .select("id")
      .eq("user_id", userId)
      .limit(1);

    if (fetchError) throw fetchError;

    // ✏️ Step 2A: update
    if (existing && existing.length > 0) {
      const { data, error } = await supabase
        .from("agent_users")
        .update(payload)
        .eq("user_id", userId)
        .select();

      if (error) throw error;

      return NextResponse.json({
        success: true,
        data: data?.[0] ?? null,
      });
    }

    // ➕ Step 2B: insert
    const { data, error } = await supabase
      .from("agent_users")
      .insert({
        user_id: userId,
        ...payload,
      })
      .select();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data: data?.[0] ?? null,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}
