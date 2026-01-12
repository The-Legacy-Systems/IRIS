import { NextResponse } from 'next/server';
import { supabaseAdmin } from '../../lib/supabaseAdmin';
import { requireUserEmailFromCookie } from '../google/utils/auth';
// GET /api/notifications?user_email=...&source=...&priority=...&unread_only=1
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const user_email  = await requireUserEmailFromCookie()
  if (!user_email) {
    return NextResponse.json(
      { ok: false, error: 'Missing user_email' },
      { status: 400 }
    );
  }

  const source = searchParams.get('source');
  const priority = searchParams.get('priority') as
    | 'info'
    | 'warning'
    | 'critical'
    | null;
  const unreadOnly = searchParams.get('unread_only') === '1';

  let query = supabaseAdmin
    .from('notifications')
    .select('*')
    .eq('user_email', user_email)
    .order('created_at', { ascending: false })
    .limit(200);

  if (source && source !== 'all') query = query.eq('source', source);
  if (priority) query = query.eq('priority', priority);
  if (unreadOnly) query = query.eq('read', false);

  const { data, error } = await query;

  if (error) {
    console.error('[GET /notifications]', error.message);
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, data });
}
