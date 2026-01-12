// src/app/api/google/calendar/list/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import { supabase } from "../../../../lib/supabaseClient";
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';

export async function GET(req: NextRequest) {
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
        console.log(email)
    const oauth2 = await getAuthedClientForEmail(email);
    const calendar = google.calendar({ version: 'v3', auth: oauth2 });

    const url = new URL(req.url);
    const now = new Date();

    
    const timeMin =
      url.searchParams.get('timeMin') ||
      new Date(now.getFullYear() - 1, 0, 1).toISOString();
    const timeMax =
      url.searchParams.get('timeMax') ||
      new Date(now.getFullYear() + 1, 11, 31).toISOString();

    console.log(` Range: ${timeMin} → ${timeMax}`);

    const { data } = await calendar.events.list({
      calendarId: 'primary',
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 2500,
    });

    const events = data.items ?? [];
    console.log(` Found ${events.length} events for ${email}`);

    return NextResponse.json({
      success: true,
      events, 
      total: events.length,
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error(' Google Calendar error:', err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status },
    );
  }
}
