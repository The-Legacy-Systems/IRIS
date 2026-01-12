// src/app/api/pipedrive/disconnect/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const userEmail = url.searchParams.get('userEmail');
    if (!userEmail) {
      return NextResponse.json({ success: false, error: 'Missing userEmail' }, { status: 400 });
    }

    console.log('🔹 Disconnecting Pipedrive for:', userEmail);

    const { error } = await supabase.from('pipedrive_tokens').delete().eq('user_id', userEmail);

    if (error) {
      console.error(' Supabase delete error:', error.message);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Disconnected from Pipedrive successfully.',
    });
  } catch (err: any) {
    console.error('Disconnect Error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
