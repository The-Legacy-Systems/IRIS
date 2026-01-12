import { NextResponse } from 'next/server';
import { sendNotification } from '../../../lib/notify';

//  Types for better IntelliSense
interface SalesforceWebhookPayload {
  user_email?: string;
  type?: 'lead' | 'opportunity' | 'task' | string;
  name?: string;
  status?: string;
  link?: string;
  [key: string]: any;
}

//  Main handler
export async function POST(req: Request) {
  try {
    const body: SalesforceWebhookPayload = await req.json();
    const { user_email, type, name, status, link } = body;

    if (!user_email) {
      console.warn(' [Salesforce Webhook] Missing user_email, skipping.');
      return NextResponse.json({ ok: true, skipped: true });
    }

    // Default notification values
    let title = ' Salesforce Update';
    let message = `${type || 'record'} "${name || ''}" updated.`;
    let priority: 'info' | 'warning' | 'critical' = 'info';

    //  Logic for specific Salesforce triggers
    if (type === 'opportunity') {
      if (status === 'Closed Won') {
        title = ' Opportunity Closed Won';
        message = `Opportunity "${name}" has been successfully closed.`;
        priority = 'critical';
      } else if (status === 'Closed Lost') {
        title = ' Opportunity Lost';
        message = `Opportunity "${name}" was marked as Closed Lost.`;
        priority = 'warning';
      } else {
        title = ' Opportunity Updated';
        message = `Opportunity "${name}" updated (status: ${status || 'N/A'}).`;
      }
    } else if (type === 'lead') {
      if (/converted/i.test(status || '')) {
        title = ' Lead Converted';
        message = `Lead "${name}" has been converted successfully.`;
        priority = 'info';
      } else if (/disqualified|invalid/i.test(status || '')) {
        title = ' Lead Disqualified';
        message = `Lead "${name}" was marked as disqualified.`;
        priority = 'warning';
      } else {
        title = ' Lead Updated';
        message = `Lead "${name}" updated (status: ${status || 'N/A'}).`;
      }
    } else if (type === 'task') {
      title = ' Task Update';
      message = `Task "${name}" updated (status: ${status || 'N/A'}).`;
      priority = 'info';
    }

    //  Send the notification to Supabase for realtime update
    await sendNotification({
      user_email,
      title,
      message,
      source: 'salesforce',
      priority,
      meta: {
        link,
        raw: body,
        timestamp: new Date().toISOString(),
      },
    });

    console.log(` [Salesforce Webhook] Notification sent for ${type}: ${name}`);
    return NextResponse.json({ ok: true, notified: true });
  } catch (err: any) {
    console.error(' [Salesforce Webhook Error]', err);

    // 🔥 Fallback system notification on failure
    try {
      await sendNotification({
        user_email: 'system@iris.ai',
        title: ' Salesforce Webhook Error',
        message: err.message || 'Failed to process Salesforce webhook.',
        source: 'salesforce',
        priority: 'critical',
      });
    } catch {
      /* ignore secondary failure */
    }

    return NextResponse.json(
      { ok: false, message: 'Salesforce webhook error', error: err.message },
      { status: 500 }
    );
  }
}
