import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';

export async function PATCH(req: Request) {
  try {
    const email = await requireUserEmailFromCookie();
    const { spreadsheetId, range, values } = await req.json();

    if (!spreadsheetId || !range || !values)
      return NextResponse.json({ error: 'spreadsheetId, range and values required' }, { status: 400 });

    const auth = await getAuthedClientForEmail(email);
    const sheets = google.sheets({ version: 'v4', auth });

    const { data } = await sheets.spreadsheets.values.update({
      spreadsheetId,
      range,
      valueInputOption: 'USER_ENTERED',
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
