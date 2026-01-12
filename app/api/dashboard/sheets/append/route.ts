import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const { sheetId, range, values } = await req.json();

   
    const cookieStore = await cookies();
    const irisUser = cookieStore.get('iris-user');

    if (!irisUser)
      return NextResponse.json({
        success: false,
        message: 'Not logged in',
        error: 'NO_COOKIE',
      });

    const user = JSON.parse(irisUser.value);

    
    const auth = new google.auth.OAuth2();
    auth.setCredentials({ access_token: user.access_token });

    const sheets = google.sheets({ version: 'v4', auth });

    await sheets.spreadsheets.values.append({
      spreadsheetId: sheetId,
      range,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values },
    });

    return NextResponse.json({
      success: true,
      message: 'Row appended successfully',
    });
  } catch (err: any) {
    console.error('[Sheets Append Error]', err);
    return NextResponse.json({
      success: false,
      message: 'Failed to append row to Google Sheet',
      error: err.message || 'UNKNOWN_ERROR',
    });
  }
}
