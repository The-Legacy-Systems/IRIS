import { NextResponse } from 'next/server';
import { supabaseAdmin } from '../../../lib/supabaseAdmin';

// POST /api/notifications/read-all { user_email }
export async function POST(req: Request) {
  const body = await req.json();
  const user_email = body.user_email as string | undefined;

  if (!user_email) {
    return NextResponse.json(
      { ok: false, error: 'Missing user_email' },
      { status: 400 }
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
}
