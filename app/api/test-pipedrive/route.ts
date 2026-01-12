import { NextResponse } from 'next/server';
import { sendNotification } from '../../lib/notify';

export async function GET() {
  try {
    const data = await sendNotification({
      user_email: 'mzawarshah296@gmail.com',
      title: ' Deal Won!',
      message: 'You successfully closed deal #1234',
      source: 'pipedrive',
      priority: 'info',
    });

    return NextResponse.json({ ok: true, data });
  } catch (err: any) {
    console.error(' sendNotification failed:', err.message);
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
