import { NextResponse } from 'next/server';
import { updateGoogleSheet, appendGoogleSheet } from '@/app/api/ai/handlers/google';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const irisUserCookie = cookieStore.get('iris-user');

    if (!irisUserCookie) {
      return NextResponse.json({ success: false, message: 'User not logged in' });
    }

    const user = JSON.parse(irisUserCookie.value);
    const { sheetId, range, values, mode } = await req.json();

    const fn = mode === 'append' ? appendGoogleSheet : updateGoogleSheet;
    const result = await fn(user.access_token, sheetId, range, values);
    return NextResponse.json(result);
  } catch (error) {
    console.error('[Sheets API Error]', error);
    return NextResponse.json({ success: false, message: 'Error updating sheet', error });
  }
}
