import { NextRequest,NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';
import { sendNotification } from '../../../../lib/notify';
import { supabase } from "../../../../lib/supabaseClient";
export async function PATCH(req: NextRequest) {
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
    const body = await req.json();

    if (!body.eventId) {
      return NextResponse.json(
        { error: 'Missing eventId in request body.' },
        { status: 400 }
      );
    }

    const oauth2 = await getAuthedClientForEmail(email);
    const calendar = google.calendar({ version: 'v3', auth: oauth2 });

    const { eventId, ...updates } = body;

    
    const requestBody: any = {
      ...(updates.summary && { summary: updates.summary }),
      ...(updates.description && { description: updates.description }),
      ...(updates.start && { start: { dateTime: updates.start } }),
      ...(updates.end && { end: { dateTime: updates.end } }),
      ...(updates.location && { location: updates.location }),
      ...(updates.attendees && { attendees: updates.attendees }),
    };

    
    const response = await calendar.events.patch({
      calendarId: 'primary',
      eventId,
      requestBody,
      sendUpdates: 'all',
    });

    const event = response.data;
    console.log(` Updated event ${eventId} for ${email}`);

    
    const summary = event.summary || updates.summary || 'Calendar Event';
    await sendNotification({
      user_email: email,
      title: ' Google Calendar Event Updated',
      message: `${summary} has been updated successfully.`,
      source: 'google',
      priority: 'info',
      meta: {
        eventId,
        summary,
        start: event.start,
        end: event.end,
        location: event.location,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Event updated successfully.',
      data: event,
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error(' Google Calendar update error:', err);

   
    try {
      const email = await requireUserEmailFromCookie();
      await sendNotification({
        user_email: email,
        title: ' Google Calendar Update Failed',
        message: err.message,
        source: 'google',
        priority: 'warning',
      });
    } catch (notifyErr) {
      console.warn('Notification error (ignored):', notifyErr);
    }

    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
