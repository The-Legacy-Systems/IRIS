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
    const { documentId } = await req.json();

    if (!documentId || typeof documentId !== 'string') {
      return NextResponse.json(
        { success: false, message: 'Missing or invalid documentId' },
        { status: 400 }
      );
    }

    const oauth2 = await getAuthedClientForEmail(email);
    const drive = google.drive({ version: 'v3', auth: oauth2 });

    // Get file name (for notification)
    const fileInfo = await drive.files.get({
      fileId: documentId,
      fields: 'name',
    });

    const title = fileInfo.data.name || 'Untitled Document';

    await drive.files.delete({ fileId: documentId });

    await sendNotification({
      user_email: email,
      title: 'Google Document Deleted',
      message: `"${title}" was deleted successfully.`,
      source: 'google',
      priority: 'warning',
      meta: { documentId, title },
    });

    return NextResponse.json({
      success: true,
      message: 'Document deleted successfully',
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error('❌ google_docs_delete error:', err);

    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
