// src/app/api/dashboard/tasks/route.ts

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getGoogleTasks } from '@/app/api/ai/handlers/google';
import { sendNotification } from '../../../lib/notify';


type GoogleTaskResult =
  | {
      success: true;
      message: string;
      data: { tasks: any[] };
    }
  | {
      success: false;
      message: string;
      error?: string;
      data?: null;
    };

export async function GET() {
  try {
    const cookieStore = await cookies();
    const irisUserCookie = cookieStore.get('iris-user');

    if (!irisUserCookie) {
      return NextResponse.json({
        success: false,
        message: 'User not logged in.',
        error: 'No iris-user cookie found',
        data: null,
      });
    }

    const user = JSON.parse(irisUserCookie.value);

    if (!user?.access_token) {
      
      await sendNotification({
        user_email: user.email,
        title: ' Google Account Disconnected',
        message: 'Your Google account is not connected. Please reconnect in settings.',
        source: 'google',
        priority: 'warning',
      });

      return NextResponse.json({
        success: false,
        message: 'Google account not connected.',
        error: 'Missing access token.',
        data: null,
      });
    }

 
    const result: GoogleTaskResult = (await getGoogleTasks(user.access_token)) as GoogleTaskResult;

    
    if (!result.success && result.error === 'TOKEN_EXPIRED') {
      await sendNotification({
        user_email: user.email,
        title: ' Google Token Expired',
        message: 'Your Google session has expired. Please reconnect your account.',
        source: 'google',
        priority: 'warning',
      });

      return NextResponse.json({
        success: false,
        message: 'Your Google account access has expired. Please reconnect in settings.',
        error: 'TOKEN_EXPIRED',
        data: null,
      });
    }

 
    if (result.success && result.data?.tasks?.length) {
      const count = result.data.tasks.length;

      await sendNotification({
        user_email: user.email,
        title: ' Google Tasks Synced',
        message: `${count} tasks successfully fetched from your Google account.`,
        source: 'google',
        priority: 'info',
        meta: {
          taskCount: count,
          syncedAt: new Date().toISOString(),
        },
      });
    }

    return NextResponse.json({
      success: result.success,
      message: result.message,
      error: result.success ? null : result.error,
      data: result.data || null,
    });
  } catch (err: any) {
    console.error('[Tasks API Error]', err);

   
    try {
      await sendNotification({
        user_email: 'system@iris.ai',
        title: ' Google Tasks Error',
        message:
          err instanceof Error
            ? err.message
            : 'Unexpected error while fetching Google tasks.',
        source: 'google',
        priority: 'critical',
      });
    } catch {
     
    }

    return NextResponse.json({
      success: false,
      message: 'Unexpected error while fetching tasks.',
      error: err instanceof Error ? err.message : 'Unknown error',
      data: null,
    });
  }
}
