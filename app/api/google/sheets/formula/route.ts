import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import { supabase } from "../../../../lib/supabaseClient";
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';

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
    const { spreadsheetId, range, formula } = await req.json();

    if (!spreadsheetId || !range || !formula)
      return NextResponse.json({ error: 'spreadsheetId, range, formula required' }, { status: 400 });

    const auth = await getAuthedClientForEmail(email);
    const sheets = google.sheets({ version: 'v4', auth });

    const { data } = await sheets.spreadsheets.values.update({
      spreadsheetId,
      range,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[`=${formula}`]],
      },
    });

    return NextResponse.json({ success: true, data });
  } catch (e: any) {
    const err = mapGoogleError(e);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status }
    );
  }
}
