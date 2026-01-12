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
    const { title, content } = await req.json();

    if (!title || typeof title !== 'string') {
      return NextResponse.json(
        { success: false, message: 'Missing document title' },
        { status: 400 }
      );
    }

    const oauth2 = await getAuthedClientForEmail(email);
    const docs = google.docs({ version: 'v1', auth: oauth2 });

    // 1️⃣ Create document
    const doc = await docs.documents.create({
      requestBody: { title },
    });

    const documentId = doc.data.documentId!;

    // 2️⃣ Insert content (optional)
    if (content && typeof content === 'string' && content.trim()) {
      await docs.documents.batchUpdate({
        documentId,
        requestBody: {
          requests: [
            {
              insertText: {
                location: { index: 1 },
                text: content,
              },
            },
          ],
        },
      });
    }

    await sendNotification({
      user_email: email,
      title: 'Google Document Created',
      message: `"${title}" was created successfully.`,
      source: 'google',
      priority: 'info',
      meta: { documentId, title },
    });

    return NextResponse.json({
      success: true,
      message: 'Document uploaded successfully',
      data: {
        documentId,
        title,
      },
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error('❌ google_docs_upload error:', err);

    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
