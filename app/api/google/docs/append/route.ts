import { NextRequest,NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';
import { sendNotification } from '../../../../lib/notify';
import { supabase } from '@/app/lib/supabaseClient';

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
    const { documentId, text } = await req.json();

    if (!documentId || typeof documentId !== 'string') {
      console.log('❌ Missing or invalid documentId');
      return NextResponse.json(
        { success: false, message: 'Missing or invalid documentId' },
        { status: 400 }
      );
    }

    if (!text || typeof text !== 'string') {
      console.log('❌ Missing text to append');
      return NextResponse.json(
        { success: false, message: 'Missing text to append' },
        { status: 400 }
      );
    }

    console.log(`📄 Appending text to doc ${documentId} for ${email}`);
    console.log('✏️ Text to append:', text);

    const oauth2 = await getAuthedClientForEmail(email);
    const docs = google.docs({ version: 'v1', auth: oauth2 });

    // Fetch document metadata (for notification only)
    const docInfo = await docs.documents.get({ documentId });
    const title = docInfo.data.title || 'Untitled Document';

    // ✅ SAFE APPEND (Google-recommended)
    const { data } = await docs.documents.batchUpdate({
      documentId,
      requestBody: {
        requests: [
          {
            insertText: {
              endOfSegmentLocation: { segmentId: '' },
              text: '\n\n' + text,
            },
          },
        ],
      },
    });

    console.log('✅ Append successful');

    // Send notification
    await sendNotification({
      user_email: email,
      title: 'Text Added to Google Document',
      message: `New content was added to "${title}".`,
      source: 'google',
      priority: 'info',
      meta: {
        documentId,
        title,
        appendedLength: text.length,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Text appended successfully',
      data,
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error('❌ google_docs_append error:', err);

    try {
      const email = await requireUserEmailFromCookie();
      await sendNotification({
        user_email: email,
        title: 'Google Docs Append Failed',
        message: err.message,
        source: 'google',
        priority: 'warning',
      });
    } catch (notifyErr) {
      console.warn('⚠️ Notification failed (ignored):', notifyErr);
    }

    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
