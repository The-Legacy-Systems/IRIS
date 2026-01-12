import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabaseClient';

export async function POST(req: Request) {
  const body = await req.json();
  const { user_email, title, message = '', source = 'System', priority = 'normal' } = body;

  if (!user_email || !title) {
    return NextResponse.json({ success: false, message: 'user_email and title required' }, { status: 400 });
  }

  const { error } = await supabase.from('notifications').insert({
    user_email, title, message, source, priority
  });

  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  return NextResponse.json({ success: true, message: 'Notification pushed' });
}
