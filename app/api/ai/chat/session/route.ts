// src/app/api/ai/chat/session/route.ts

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';
import { apiResponse } from '@/app/api/utils/apiResponse';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { user_id, title } = body;

        if (!user_id || !title) {
            return NextResponse.json(apiResponse({
                data: null,
                error: 'Missing user_id or title',
                message: 'Required fields are missing',
                success: false,
            }));
        }

        const { data, error } = await supabaseAdmin
            .from('chat_sessions')
            .insert([{ user_id, title }])
            .select();

        if (error) throw new Error(error.message);

        return NextResponse.json(apiResponse({
            data,
            error: null,
            message: 'Chat session created successfully',
            success: true,
        }));
    } catch (err: unknown) {
        return NextResponse.json(apiResponse({
            data: null,            
            error: (err instanceof Error ? err.message : 'Unknown error in session creation'),
            message: 'Failed to create session',
            success: false,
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
