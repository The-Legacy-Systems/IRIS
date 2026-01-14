// src/app/api/ai/chat/session/route.ts

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';
import { apiResponse } from '@/app/api/utils/apiResponse';

export async function POST(req: Request) {
  try {
    const body = await req.json(); 
    console.log("Incoming body:", body);

    const { user_id, title } = body;

    if (!user_id || !title) {
      return NextResponse.json(apiResponse({
        success: false,
        message: 'Required fields are missing',
        error: 'user_id or title missing',
        data: null,
      }));
    }

    const { data, error } = await supabaseAdmin
      .from('chat_sessions')
      .insert([{ user_id, title, preview: '' }])
      .select()
      .single();

    if (error) throw error;

    console.log("DB inserted row:", data);

    return NextResponse.json(apiResponse({
      success: true,
      message: 'Chat session created successfully',
      data,
      error: null,
    }));
  } catch (err: unknown) {
    return NextResponse.json(apiResponse({
      success: false,
      message: 'Failed to create session',
      error: err instanceof Error ? err.message : 'Unknown error',
      data: null,
    }));
  }
}



export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const user_id = searchParams.get('user_id');

    if (!user_id) {
        return NextResponse.json(apiResponse({
            data: null,
            error: 'user_id missing',
            message: 'User ID required',
            success: false,
        }));
    }

    const { data, error } = await supabaseAdmin
        .from('chat_sessions')
        .select('*')
        .eq('user_id', user_id)
        .order('created_at', { ascending: false });

    if (error) {
        return NextResponse.json(apiResponse({
            data: null,
            error: error.message,
            message: 'Failed to fetch chat sessions',
            success: false,
        }));
    }

    return NextResponse.json(apiResponse({
        data,
        error: null,
        message: 'Chat sessions fetched successfully',
        success: true,
    }));
}
