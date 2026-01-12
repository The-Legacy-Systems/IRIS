import { NextResponse } from 'next/server';
import { sendNotification } from '../../lib/notify';


export async function GET() {
  try {
    const testUser = 'mzawarshah296@gmail.com'; 

    const notif = await sendNotification({
      user_email: testUser,
      title: ' Test Notification',
      message: 'This is a live test notification from /api/test route.',
      source: 'system',
      priority: 'info',
    });

    return NextResponse.json({ ok: true, data: notif });
  } catch (err: any) {
    console.error(' [GET /api/test] Error:', err.message);
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
