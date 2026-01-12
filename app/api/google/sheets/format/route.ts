import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import { supabase } from "../../../../lib/supabaseClient";
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';

export async function PATCH(req: Request) {
  try {
    const email = await requireUserEmailFromCookie();
    const { spreadsheetId, requests } = await req.json();

    if (!spreadsheetId || !requests) {
      return NextResponse.json(
        { success: false, message: 'Missing spreadsheetId or requests.' },
        { status: 400 }
      );
    }

    const oauth2 = await getAuthedClientForEmail(email);
    const sheets = google.sheets({ version: 'v4', auth: oauth2 });

    const { data } = await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests },
    });

    return NextResponse.json({ success: true, data });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error('[Sheets Format Error]', err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
