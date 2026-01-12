import { NextRequest,NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';
import { sendNotification } from '../../../../lib/notify'; 
import { supabase } from '@/app/lib/supabaseClient';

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
    const { documentId, newText } = await req.json();

    if (!documentId || !newText) {
      return NextResponse.json(
        { success: false, message: 'documentId and newText required' },
        { status: 400 }
      );
    }

    const oauth2 = await getAuthedClientForEmail(email);
    const docs = google.docs({ version: 'v1', auth: oauth2 });

    
    const docInfo = await docs.documents.get({ documentId });
    const title = docInfo.data.title || 'Untitled Document';
    const endIndex = docInfo.data.body?.content?.slice(-1)[0]?.endIndex || 1;

   
    const { data } = await docs.documents.batchUpdate({
      documentId,
      requestBody: {
        requests: [
          {
            deleteContentRange: {
              range: { startIndex: 1, endIndex: endIndex - 1 },
            },
          },
          {
            insertText: {
              endOfSegmentLocation: { segmentId: '' },
              text: newText,
            },
          },
        ],
      },
    });

    console.log(` Document updated: ${documentId} by ${email}`);

    
    await sendNotification({
      user_email: email,
      title: ' Google Document Updated',
      message: `${title} has been successfully updated.`,
      source: 'google',
      priority: 'info',
      meta: {
        documentId,
        title,
        updateLength: newText.length,
      },
    });

    return NextResponse.json({ success: true, data });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error(' Google Docs update error:', err);

  
    try {
      const email = await requireUserEmailFromCookie();
      await sendNotification({
        user_email: email,
        title: ' Google Docs Update Failed',
        message: err.message,
        source: 'google',
        priority: 'warning',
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
