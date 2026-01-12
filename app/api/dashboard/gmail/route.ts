// src/app/api/dashboard/gmail/route.ts
import { NextResponse } from 'next/server';
import { getGmailUnreadCount } from '@/app/api/ai/handlers/google';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const irisUserCookie = cookieStore.get('iris-user');

   
    if (!irisUserCookie) {
      return NextResponse.json({
        success: false,
        message: 'User not logged in.',
        error: 'NO_COOKIE',
      });
    }

    const user = JSON.parse(irisUserCookie.value);
    const userId = user?.id;

    if (!userId) {
      return NextResponse.json({
        success: false,
        message: 'Invalid user session.',
        error: 'NO_USER_ID',
      });
    }

    
    const result = await getGmailUnreadCount(userId);

   
    if (!result.success && /expired|invalid|reconnect/i.test(result.message)) {
      return NextResponse.json({
        success: false,
        reconnect: true,
        message:
          'Your Gmail session has expired. Please reconnect your Google account in settings.',
        error: 'TOKEN_EXPIRED',
      });
    }

    
    return NextResponse.json({
      success: result.success,
      message: result.message ?? 'Gmail data fetched successfully',
      data: result.data ?? {},
      error: !result.success ? result.message : null, 
    });
  } catch (error: any) {
    console.error('[Gmail API] Error:', error);
    return NextResponse.json({
      success: false,
      message: 'Unexpected error while fetching Gmail data.',
      error: error.message || 'UNKNOWN_ERROR',
    });
  }
}
