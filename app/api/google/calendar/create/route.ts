import { NextRequest,NextResponse } from "next/server";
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

    // ✅ BUILD DATETIME
    const startDateTime = `${body.date}T${body.startTime}:00`;
    const endDateTime = `${body.date}T${body.endTime}:00`;

    const result=await google_calendar_create(email, {
      summary: body.title,
      description: body.description,
      location: body.location,
      start: startDateTime, // ✅ STRING
      end: endDateTime,     // ✅ STRING
      attendees: body.attendees?.map((email: string) => ({ email })),
    });


    console.log("[Calendar] Google result:", result);

    // 🔔 APP NOTIFICATION
    if (result.success) {
      await sendNotification({
        user_email: email,
        title: "Calendar Event Created",
        message: `Event "${body.title}" scheduled on ${body.date}`,
        type: "calendar",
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
