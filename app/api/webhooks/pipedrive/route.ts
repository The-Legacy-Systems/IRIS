import { NextResponse } from "next/server";
import { supabase } from "../../../lib/supabaseClient";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const { user_email, deal_title, stage_name } = body;

    const { data, error } = await supabase
      .from("notifications")
      .insert({
        user_email,
        title: " Pipedrive Update",
        message: `Deal "${deal_title}" moved to stage "${stage_name}"`,
        source: "pipedrive",
        priority: "info",
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ ok: true, data });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
