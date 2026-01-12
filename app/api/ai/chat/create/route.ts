// src/app/api/ai/chat/create/route.ts
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';
import { apiResponse } from '@/app/api/utils/apiResponse';

export async function POST(req: Request) {
    try {
        const { user_id, title } = await req.json();

        if (!user_id || !title) {
            return NextResponse.json(apiResponse({
                success: false,
                message: 'Missing required fields.',
                error: 'user_id and title are required',
                data: null,
            }));
        }

        const { data, error } = await supabaseAdmin
            .from('chat_sessions')
            .insert([{ user_id, title, preview: '', created_at: new Date().toISOString() }])
            .select()
            .single();

        if (error) {
            return NextResponse.json(apiResponse({
                success: false,
                message: 'Failed to create chat session',
                error: error.message,
                data: null,
            }));
        }

        return NextResponse.json(apiResponse({
            success: true,
            message: 'Chat session created successfully',
            data,
            error: null,
        }));
    } catch (err: unknown) {
        return NextResponse.json(apiResponse({
            success: false,
            message: 'Server error',
            error: (err instanceof Error ? err.message : 'An unexpected error in chat creation'),
            data: null,
        }));
    }
}
