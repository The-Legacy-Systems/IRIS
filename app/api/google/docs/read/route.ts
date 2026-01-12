import { NextRequest,NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';
import { supabase } from '@/app/lib/supabaseClient';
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
    const url = new URL(req.url);
    const documentId = url.searchParams.get('documentId');

    if (!documentId) {
      return NextResponse.json({ success: false, message: 'documentId required' }, { status: 400 });
    }

    const oauth2 = await getAuthedClientForEmail(email);
    const docs = google.docs({ version: 'v1', auth: oauth2 });

    const { data } = await docs.documents.get({ documentId });

    
    const extractText = (body: any) => {
      let text = '';
      if (body?.content) {
        for (const c of body.content) {
          const p = c.paragraph;
          if (p && p.elements) {
            for (const e of p.elements) {
              text += e.textRun?.content || '';
            }
          }
        }
      }
      return text.trim();
    };

    const plainText = extractText(data.body);

    return NextResponse.json({
      success: true,
      documentId,
      title: data.title,
      text: plainText,
      body: data.body,
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }
}
