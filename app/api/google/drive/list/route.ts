import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  requireUserEmailFromCookie,
  mapGoogleError,
} from '@/app/api/google/utils/auth';

export async function GET() {
  try {
    const email = await requireUserEmailFromCookie();
    const oauth2 = await getAuthedClientForEmail(email);
    const drive = google.drive({ version: 'v3', auth: oauth2 });

    const { data } = await drive.files.list({
      fields: 'files(id, name, mimeType, webViewLink, parents, modifiedTime)',
      q: 'trashed = false',
      pageSize: 100,
    });

    return NextResponse.json({ success: true, data });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error('[Drive List Error]', err);

    
    const isAuthError =
      e?.code === 401 ||
      e?.response?.status === 401 ||
      (e?.message && e.message.includes('Invalid Credentials'));

    if (isAuthError) {
      return NextResponse.json({
        success: false,
        reconnect: true, 
        message: 'Your Google session expired. Please reconnect your account.',
      });
    }

    return NextResponse.json({
      success: false,
      message: err.message || 'Failed to fetch Google Drive files.',
    });
  }
}
