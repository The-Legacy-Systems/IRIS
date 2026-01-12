import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    
    const cookieStore = await cookies();
    const irisUser = cookieStore.get('iris-user');

    if (!irisUser) {
      return NextResponse.json({
        success: false,
        message: 'Not logged in',
      });
    }

    const user = JSON.parse(irisUser.value);
    const { title, content } = await req.json();

    
    const auth = new google.auth.OAuth2();
    auth.setCredentials({ access_token: user.access_token });

    
    const drive = google.drive({ version: 'v3', auth });
    const docs = google.docs({ version: 'v1', auth });

    
    const file = await drive.files.create({
      requestBody: {
        name: title || 'Untitled Document',
        mimeType: 'application/vnd.google-apps.document',
      },
      fields: 'id',
    });

   
    if (content && file.data.id) {
      await docs.documents.batchUpdate({
        documentId: file.data.id,
        requestBody: {
          requests: [
            {
              insertText: {
                text: content,
                endOfSegmentLocation: {}, 
              },
            },
          ],
        },
      });
    }

    return NextResponse.json({ success: true, data: file.data });
  } catch (err: any) {
    console.error('[Docs Create] Error:', err);
    return NextResponse.json({
      success: false,
      error: err.message || 'Unknown error',
    });
  }
}
