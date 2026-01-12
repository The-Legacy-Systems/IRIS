import { NextRequest,NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';
import { supabase } from "../../../../lib/supabaseClient";

export async function POST(req: NextRequest) {
  try {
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
    const oauth2 = await getAuthedClientForEmail(email);
    const calendar = google.calendar({ version: 'v3', auth: oauth2 });

    const body = await req.json();
   

    if (!body.timeMin || !body.timeMax || !body.items) {
      return NextResponse.json(
        { success: false, message: 'Missing required parameters: timeMin, timeMax, items.' },
        { status: 400 }
      );
    }

    const { data } = await calendar.freebusy.query({
      requestBody: {
        timeMin: body.timeMin,
        timeMax: body.timeMax,
        items: body.items,
        timeZone: body.timeZone || 'UTC',
      },
    });

    
    const busyTimes = data.calendars?.primary?.busy || [];
    const freeSlots = [];
    if (busyTimes.length === 0) {
      freeSlots.push({ start: body.timeMin, end: body.timeMax });
    }

    return NextResponse.json({
      success: true,
      email,
      timeRange: { start: body.timeMin, end: body.timeMax },
      busyTimes,
      freeSlots,
      raw: data,
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error(' Google Calendar availability error:', err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status }
    );
  }
}
