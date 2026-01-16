import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import { 
  getAuthedClientForEmail, 
  requireUserEmailFromCookie, 
  mapGoogleError 
} from '@/app/api/google/utils/auth';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const fileId = searchParams.get('fileId');
    const fileName = searchParams.get('fileName') || 'download';

    const user = await requireUserEmailFromCookie();
    if (!fileId) {
      return NextResponse.json({ error: 'File ID is required' }, { status: 400 });
    }

    const oauth2 = await getAuthedClientForEmail(user);
    const drive = google.drive({ version: 'v3', auth: oauth2 });

    // 1. File ka metadata fetch karein (MimeType pata karne ke liye)
    const metadata = await drive.files.get({
      fileId: fileId,
      fields: 'name, mimeType',
    });

    const mimeType = metadata.data.mimeType;

    // 2. File content fetch karein
    // Note: Google Docs/Sheets ke liye 'export' use hota hai, normal files ke liye 'get'
    let response;
    
    if (mimeType?.includes('vnd.google-apps')) {
      // Agar Google Doc/Sheet hai to PDF mein export karein
      response = await drive.files.export({
        fileId: fileId,
        mimeType: 'application/pdf',
      }, { responseType: 'stream' });
    } else {
      // Normal files (Image, PDF, Zip) ke liye
      response = await drive.files.get({
        fileId: fileId,
        alt: 'media',
      }, { responseType: 'stream' });
    }

    // 3. Headers set karein taaki browser download trigger kare
    const headers = new Headers();
    headers.set('Content-Disposition', `attachment; filename="${fileName}"`);
    headers.set('Content-Type', mimeType || 'application/octet-stream');

    return new Response(response.data as any, { headers });

  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error('[Drive Download Error]', err);
    return NextResponse.json({ error: err.message }, { status: err.status || 500 });
  }
}