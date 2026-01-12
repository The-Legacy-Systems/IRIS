import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  requireUserEmailFromCookie,
  mapGoogleError,
} from '@/app/api/google/utils/auth';

export async function DELETE(req: Request) {
  try {
    const { fileId } = await req.json();
    const email = await requireUserEmailFromCookie();
    const oauth2 = await getAuthedClientForEmail(email);
    const drive = google.drive({ version: 'v3', auth: oauth2 });

    await drive.files.delete({ fileId });

    return NextResponse.json({ success: true, message: 'File deleted successfully' });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error('[Drive Delete Error]', err);
    return NextResponse.json({ success: false, message: err.message });
  }
}
