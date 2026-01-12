// src/lib/notify.ts
import { createClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import {
  Notification,
  NotificationMessage,
  NotificationPrefs,
  NotificationPriority,
} from '@/types-interfaces/notifications';

// -----------------------------
// 🔢 Priority rank for filtering
// -----------------------------
const priorityRank: Record<NotificationPriority, number> = {
  info: 1,
  warning: 2,
  critical: 3,
};

// -----------------------------
// 🧠 Load user preferences safely
// -----------------------------
async function getPrefs(user_email: string): Promise<NotificationPrefs | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from('notification_prefs')
      .select('*')
      .eq('user_email', user_email)
      .maybeSingle();

    if (error) {
      console.error('[notify:getPrefs] Error loading prefs:', error.message);
      return null;
    }

    if (!data) {
      // Default preferences if user has none saved yet
      return {
        user_email,
        channel_in_app: true,
        channel_email: false,
        channel_push: false,
        google_enabled: true,
        pipedrive_enabled: true,
        salesforce_enabled: true,
        min_priority: 'info',
      };
    }

    const allowed: NotificationPriority[] = ['info', 'warning', 'critical'];
    const min_priority: NotificationPriority = allowed.includes(data.min_priority)
      ? data.min_priority
      : 'info';

    return {
      user_email,
      channel_in_app: data.channel_in_app ?? true,
      channel_email: data.channel_email ?? false,
      channel_push: data.channel_push ?? false,
      google_enabled: data.google_enabled ?? true,
      pipedrive_enabled: data.pipedrive_enabled ?? true,
      salesforce_enabled: data.salesforce_enabled ?? true,
      min_priority,
    };
  } catch (err: any) {
    console.error('[notify:getPrefs] Fatal error:', err.message);
    return null;
  }
}

// -----------------------------
// 🚀 Send notification (insert + broadcast)
// -----------------------------
export async function sendNotification(
  payload: NotificationMessage
): Promise<Notification | null> {
  const {
    user_email,
    title,
    message,
    source,
    priority = 'info',
    meta = null,
  } = payload;

  if (!user_email) {
    console.warn('[notify] Missing user_email in payload');
    return null;
  }
  if (!title) {
    console.warn('[notify] Missing title in payload');
    return null;
  }

  // ⚙️ Step 1: Load preferences
  const prefs = await getPrefs(user_email);

  // ⚙️ Step 2: Check source + priority filters
  if (prefs) {
    const sourceKey =
      source === 'google'
        ? 'google_enabled'
        : source === 'pipedrive'
        ? 'pipedrive_enabled'
        : source === 'salesforce'
        ? 'salesforce_enabled'
        : null;

    if (sourceKey && (prefs as any)[sourceKey] === false) {
      console.log(`[notify] Source "${source}" disabled for ${user_email}, skipping.`);
      return null;
    }

    if (priorityRank[priority] < priorityRank[prefs.min_priority]) {
      console.log(
        `[notify] Priority "${priority}" < min "${prefs.min_priority}" for ${user_email}, skipping.`
      );
      return null;
    }
  }

  // ⚙️ Step 3: Insert into DB
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .insert({
      user_email,
      title,
      message,
      source,
      priority,
      meta,
    })
    .select('*')
    .single();

  if (error) {
    console.error('[notify] Insert error:', error.message);
    throw new Error(error.message);
  }

  // ⚙️ Step 4: Broadcast event (optional realtime)
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const supabase = createClient(supabaseUrl, supabaseAnon, {
      auth: { persistSession: false },
    });

    await supabase.channel('notifications-feed').send({
      type: 'broadcast',
      event: 'new-notification',
      payload: data,
    });
  } catch (broadcastErr: any) {
    console.warn('[notify] Broadcast failed (non-critical):', broadcastErr.message);
  }

  return data as Notification;
}
