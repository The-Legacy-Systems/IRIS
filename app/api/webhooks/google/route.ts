import { NextResponse } from "next/server";
import { supabase } from "../../../lib/supabaseClient";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { user_email, event_name, event_time } = body;

    const { data, error } = await supabase
      .from("notifications")
      .insert({
        user_email,
        title: " Google Calendar Update",
        message: `Event "${event_name}" scheduled for ${event_time}`,
        source: "google",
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
