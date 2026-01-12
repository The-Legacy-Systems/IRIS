import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';
import { supabase } from "../../../../lib/supabaseClient";
import { sendNotification } from '../../../../lib/notify'; 

export async function DELETE(req: NextRequest) {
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
    const { eventId, summary } = await req.json(); 

    if (!eventId) {
      return NextResponse.json(
        { success: false, message: 'Missing eventId in request body.' },
        { status: 400 }
      );
    }

    
    const oauth2 = await getAuthedClientForEmail(email);
    const calendar = google.calendar({ version: 'v3', auth: oauth2 });

   
    await calendar.events.delete({
      calendarId: 'primary',
      eventId,
      sendUpdates: 'all',
    });

    console.log(` Deleted event ${eventId} for ${email}`);

    
    await sendNotification({
      user_email: email,
      title: ' Google Calendar Event Deleted',
      message: summary
        ? `The event "${summary}" has been deleted.`
        : 'A Google Calendar event was deleted successfully.',
      source: 'google',
      priority: 'warning',
      meta: { eventId },
    });

    return NextResponse.json({
      success: true,
      message: 'Event deleted successfully.',
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error(' Google Calendar delete error:', err);

    
    try {
      const email = await requireUserEmailFromCookie();
      await sendNotification({
        user_email: email,
        title: ' Google Calendar Delete Failed',
        message: err.message,
        source: 'google',
        priority: 'critical',
      });
    } catch (notifyErr) {
      console.warn('Notification failed (ignored):', notifyErr);
    }

    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
