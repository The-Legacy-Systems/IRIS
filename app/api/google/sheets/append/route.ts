import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';

export async function POST(req: Request) {
  try {
    const email = await requireUserEmailFromCookie();
    const { spreadsheetId, range = 'Sheet1', values } = await req.json();

    if (!spreadsheetId || !values)
      return NextResponse.json({ error: 'spreadsheetId and values required' }, { status: 400 });

    const auth = await getAuthedClientForEmail(email);
    const sheets = google.sheets({ version: 'v4', auth });

    const { data } = await sheets.spreadsheets.values.append({
      spreadsheetId,
      range,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values },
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
