import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const { docId, text } = await req.json();

    
    const cookieStore = await cookies();
    const irisUser = cookieStore.get('iris-user');

    if (!irisUser)
      return NextResponse.json({
        success: false,
        message: 'Not logged in',
      });

    const user = JSON.parse(irisUser.value);

   
    const auth = new google.auth.OAuth2();
    auth.setCredentials({ access_token: user.access_token });

    const docs = google.docs({ version: 'v1', auth });

 
    await docs.documents.batchUpdate({
      documentId: docId,
      requestBody: {
        requests: [
          {
            insertText: {
              text,
              endOfSegmentLocation: {}, 
            },
          },
        ],
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Document updated successfully',
    });
  } catch (err: any) {
    console.error('[Docs Update Error]', err);
    return NextResponse.json({
      success: false,
      error: err.message || 'Unknown error',
    });
  }
}
