import { NextResponse } from 'next/server';
import { supabaseAdmin } from '../../lib/supabaseAdmin';
import {
  NotificationPrefs,
  NotificationPriority,
} from '../../types-interfaces/notifications';


export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const user_email = searchParams.get('user_email');

  if (!user_email) {
    return NextResponse.json(
      { ok: false, error: 'Missing user_email' },
      { status: 400 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from('notification_prefs')
    .select('*')
    .eq('user_email', user_email)
    .maybeSingle();

  if (error) {
    console.error('[GET /notification-prefs]', error.message);
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  const allowed: NotificationPriority[] = ['info', 'warning', 'critical'];

  const prefs: NotificationPrefs =
    data && Object.keys(data).length
      ? {
          user_email,
          channel_in_app: !!data.channel_in_app,
          channel_email: !!data.channel_email,
          channel_push: !!data.channel_push,
          google_enabled: data.google_enabled ?? true,
          pipedrive_enabled: data.pipedrive_enabled ?? true,
          salesforce_enabled: data.salesforce_enabled ?? true,
          min_priority: allowed.includes(data.min_priority)
            ? data.min_priority
            : 'info',
        }
      : {
          user_email,
          channel_in_app: true,
          channel_email: false,
          channel_push: false,
          google_enabled: true,
          pipedrive_enabled: true,
          salesforce_enabled: true,
          min_priority: 'info',
        };

  return NextResponse.json({ ok: true, data: prefs });
}


export async function PUT(req: Request) {
  const body = await req.json();
  const user_email = body.user_email as string | undefined;

  if (!user_email) {
    return NextResponse.json(
      { ok: false, error: 'Missing user_email' },
      { status: 400 }
    );
  }

  const patch: Partial<NotificationPrefs> = {
    channel_in_app:
      typeof body.channel_in_app === 'boolean'
        ? body.channel_in_app
        : undefined,
    channel_email:
      typeof body.channel_email === 'boolean'
        ? body.channel_email
        : undefined,
    channel_push:
      typeof body.channel_push === 'boolean'
        ? body.channel_push
        : undefined,
    google_enabled:
      typeof body.google_enabled === 'boolean'
        ? body.google_enabled
        : undefined,
    pipedrive_enabled:
      typeof body.pipedrive_enabled === 'boolean'
        ? body.pipedrive_enabled
        : undefined,
    salesforce_enabled:
      typeof body.salesforce_enabled === 'boolean'
        ? body.salesforce_enabled
        : undefined,
  };

  const allowed: NotificationPriority[] = ['info', 'warning', 'critical'];
  if (body.min_priority && allowed.includes(body.min_priority)) {
    patch.min_priority = body.min_priority;
  }

  const { data, error } = await supabaseAdmin
    .from('notification_prefs')
    .upsert(
      {
        user_email,
        ...patch,
      },
      { onConflict: 'user_email' }
    )
    .select('*')
    .single();

  if (error) {
    console.error('[PUT /notification-prefs]', error.message);
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, data });
}
