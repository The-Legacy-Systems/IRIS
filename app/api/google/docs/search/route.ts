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
    const q = (url.searchParams.get('q') || '').trim();

   
    if (!q) {
      return NextResponse.json({
        success: true,
        message: 'No query provided — returning all Google Docs.',
        data: [],
      });
    }

    
    const oauth2 = await getAuthedClientForEmail(email);
    const drive = google.drive({ version: 'v3', auth: oauth2 });

    
    const { data } = await drive.files.list({
      q: `(mimeType='application/vnd.google-apps.document') and name contains '${q.replace(
        /'/g,
        "\\'"
      )}' and trashed=false`,
      fields: 'files(id,name,webViewLink,owners,modifiedTime)',
      pageSize: 50,
    });

    
    return NextResponse.json({
      success: true,
      message: `Found ${data.files?.length || 0} Google Docs matching '${q}'`,
      data: data.files || [],
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error(' google_docs_search error:', err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
