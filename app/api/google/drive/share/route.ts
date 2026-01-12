import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  requireUserEmailFromCookie,
  mapGoogleError,
} from '@/app/api/google/utils/auth';
import { sendNotification } from '../../../../lib/notify'; 

export async function POST(req: Request) {
  try {
    const { fileId, emailAddress, role = 'reader' } = await req.json();
    const user = await requireUserEmailFromCookie();

    if (!fileId || !emailAddress) {
      return NextResponse.json(
        { success: false, message: 'Missing fileId or emailAddress' },
        { status: 400 }
      );
    }

    const oauth2 = await getAuthedClientForEmail(user);
    const drive = google.drive({ version: 'v3', auth: oauth2 });

    
    const file = await drive.files.get({
      fileId,
      fields: 'id, name, mimeType, webViewLink',
    });

  
    await drive.permissions.create({
      fileId,
      requestBody: {
        type: 'user',
        role,
        emailAddress,
      },
      sendNotificationEmail: false,
    });

    console.log(` Shared file ${fileId} (${file.data.name}) with ${emailAddress}`);

    
    await sendNotification({
      user_email: user,
      title: ' File Shared via Google Drive',
      message: `${file.data.name || 'A file'} was shared with ${emailAddress} as ${role}.`,
      source: 'google',
      priority: 'info',
      meta: {
        fileId,
        fileName: file.data.name,
        sharedWith: emailAddress,
        role,
        link: file.data.webViewLink,
      },
    });

    return NextResponse.json({
      success: true,
      message: `File shared with ${emailAddress} (${role}) successfully.`,
      file: file.data,
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error(' [Drive Share Error]', err);

    
    try {
      const user = await requireUserEmailFromCookie();
      await sendNotification({
        user_email: user,
        title: ' Google Drive Share Failed',
        message: err.message,
        source: 'google',
        priority: 'warning',
      });
    } catch (notifyErr) {
      console.warn('Notification failed (ignored):', notifyErr);
    }

    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
