import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { google_calendar_create } from "@/app/api/google/handlers";
import { sendNotification } from "../../../../lib/notify";
import { supabase } from "../../../../lib/supabaseClient";
import { requireUserEmailFromCookie } from "@/app/api/google/utils/auth";

export async function POST(req: NextRequest) {
  console.log("[Calendar] Incoming create event request...");

  try {
    const body = await req.json();
    console.log("[Calendar] Body received:", body);

    // Get email either from userId or from cookie
    const userId = req.nextUrl.searchParams.get("userId") || undefined;
    let email = "";

    if (!userId) {
      email = await requireUserEmailFromCookie();
    } else {
      const { data, error } = await supabase
        .from("google_users")
        .select("email")
        .eq("id", userId)
        .limit(1)
        .single();

      if (error) throw new Error(error.message);
      if (!data?.email) throw new Error("No email found for this userId.");

      email = data.email;
    }

    // 🔹 BUILD DATE-TIME OBJECTS
    let startDateTime: Date;
    let endDateTime: Date;

    if (body.start?.dateTime && body.end?.dateTime) {
      // Use provided start/end
      startDateTime = new Date(body.start.dateTime);
      endDateTime = new Date(body.end.dateTime);
    } else {
      // Fallback to date + optional startTime/endTime
      startDateTime = new Date(`${body.date}T${body.startTime || "00:00"}:00`);
      endDateTime = new Date(`${body.date}T${body.endTime || "23:59"}:00`);
    }

    // Prevent zero-length events
    if (startDateTime.getTime() >= endDateTime.getTime()) {
      endDateTime.setMinutes(startDateTime.getMinutes() + 1);
    }

    const eventPayload = {
      summary: body.title || body.summary || "No Title",
      description: body.description || "",
      location: body.location || "",
      start: startDateTime.toISOString(),
      end: endDateTime.toISOString(),
      attendees: body.attendees?.map((att: any) => ({ email: att.email || att })) || [],
      colorId: body.colorId || "default",
    };

    console.log("🚨 FINAL EVENT SENT TO GOOGLE:", eventPayload);

    const result = await google_calendar_create(email, eventPayload);

    console.log("[Calendar] Google result:", result);

    // 🔔 App notification
    if (result.success) {
      await sendNotification({
        user_email: email,
        title: "Calendar Event Created",
        message: `Event "${eventPayload.summary}" scheduled on ${startDateTime.toDateString()}`,
        source: "google",
      });
    }

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("[Calendar Error]", err);
    return NextResponse.json({
      success: false,
      message: err?.message || "Calendar create failed",
    });
  }
}
