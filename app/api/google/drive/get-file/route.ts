import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  requireUserEmailFromCookie,
  mapGoogleError,
} from '@/app/api/google/utils/auth';

export async function POST(req: Request) {
  try {
    const { fileId } = await req.json();
    const email = await requireUserEmailFromCookie();
    const oauth2 = await getAuthedClientForEmail(email);
    const drive = google.drive({ version: 'v3', auth: oauth2 });

    const { data } = await drive.files.get({
      fileId,
      fields: 'id, name, mimeType, webViewLink, size, modifiedTime',
    });

    return NextResponse.json({ success: true, data });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error('[Drive GetFile Error]', err);
    return NextResponse.json({ success: false, message: err.message });
  }
}
