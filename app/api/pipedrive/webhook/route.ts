import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabaseClient';


export async function POST(req: Request) {
  const body = await req.json();
  const { current, meta } = body;

  const event = meta?.action || 'updated';
  const object = meta?.object || 'deal';
  const user_email = meta?.user?.email || 'system@iris.ai';

  const title = `Pipedrive ${object} ${event}`;
  const message = `${current?.title || current?.name || 'Record'} ${event} successfully.`;

  const { error } = await supabase.from('notifications').insert({
    user_email,
    title,
    message,
    source: 'Pipedrive',
    priority: 'normal',
  });

  if (error) console.error('Notification insert error:', error);

  return NextResponse.json({ success: !error, message: error ? error.message : 'Notification created' });
}
