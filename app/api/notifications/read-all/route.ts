import { NextResponse } from 'next/server';
import { supabaseAdmin } from '../../../lib/supabaseAdmin';
import { requireUserEmailFromCookie } from '@/app/api/google/utils/auth';

// Humne POST rakha hai taaki frontend match kare
export async function POST(req: Request) {
  try {
    // Frontend se email mangne ki zaroorat nahi, cookie se nikalo
    const user_email = await requireUserEmailFromCookie();

    if (!user_email) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized: No email found in session' },
        { status: 401 }
      );
    }

    const { error } = await supabaseAdmin
      .from('notifications')
      .update({ read: true })
      .eq('user_email', user_email)
      .eq('read', false);

    if (error) {
      console.error('[POST /notifications/read-all]', error.message);
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('[Notifications Error]', e);
    return NextResponse.json(
      { ok: false, error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}