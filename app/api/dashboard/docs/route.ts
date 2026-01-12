import { NextResponse } from 'next/server';
import { createGoogleDoc } from '@/app/api/ai/handlers/google';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const irisUserCookie = cookieStore.get('iris-user');

    if (!irisUserCookie) {
      return NextResponse.json({ success: false, message: 'User not logged in' });
    }

    const user = JSON.parse(irisUserCookie.value);
    const { title, content } = await req.json();

   
    const result = await createGoogleDoc(user.id, title, content);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[Docs API Error]', error);
    return NextResponse.json({
      success: false,
      message: 'Error creating doc',
      error: error.message || 'UNKNOWN_ERROR',
    });
  }
}
