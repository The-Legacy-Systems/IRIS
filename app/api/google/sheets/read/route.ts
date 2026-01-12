import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';

export async function GET(req: Request) {
  try {
    const email = await requireUserEmailFromCookie();
    const url = new URL(req.url);
    const spreadsheetId = url.searchParams.get('spreadsheetId');
    const range = url.searchParams.get('range') || 'Sheet1!A1:Z1000';

    if (!spreadsheetId)
      return NextResponse.json({ error: 'spreadsheetId required' }, { status: 400 });

    const auth = await getAuthedClientForEmail(email);
    const sheets = google.sheets({ version: 'v4', auth });

    const { data } = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range,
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
