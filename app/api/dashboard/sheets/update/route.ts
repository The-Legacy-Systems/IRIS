import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { updateGoogleSheet } from '@/app/api/ai/handlers/google';

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const irisUserCookie = cookieStore.get('iris-user');

    if (!irisUserCookie) {
      return NextResponse.json({ success: false, message: 'User not logged in' });
    }

    const user = JSON.parse(irisUserCookie.value);
    const { sheetId, range, values } = await req.json();

    const result = await updateGoogleSheet(user.access_token, sheetId, range, values);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[Sheets Update API Error]', error);
    return NextResponse.json({
      success: false,
      message: error.message || 'Error updating sheet',
    });
  }
}
