// src/app/api/ai/chat/history/route.ts

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';
import { apiResponse } from '@/app/api/utils/apiResponse';
import { getUserIdFromCookies } from "@/app/api/utils/getUserIdFromCookies";
import { supabase } from '@/app/lib/supabaseClient';
import { id } from 'date-fns/locale';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { user_id, title, preview } = body;

        if (!user_id || !title || !preview) {
            return NextResponse.json(apiResponse({
                data: null,
                error: 'Missing required fields',
                message: 'user_id, title and preview are required',
                success: false,
            }));
        }

        const { data, error } = await supabaseAdmin
            .from('chat_sessions')
            .update({ preview })
            .eq('user_id', user_id)
            .eq('title', title)
            .select();

        if (error) throw new Error(error.message);

        return NextResponse.json(apiResponse({
            data,
            error: null,
            message: 'Chat session preview updated successfully',
            success: true,
        }));
    } catch (err: unknown) {
        return NextResponse.json(apiResponse({
            data: null,
            error: (err instanceof Error ? err.message : 'An unexpected error in session creation'),
            message: 'Failed to create session',
            success: false,
        }));
    }
}

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const user_id = await getUserIdFromCookies();

    if (!user_id) {
        return NextResponse.json(apiResponse({
            data: null,
            error: 'user_id missing',
            message: 'User ID is required',
            success: false,
        }));
    }

    console.log("The User_id will be there",user_id)

    const { data: userData, error: userError } = await supabaseAdmin.from('google_users').select('*').eq('id', user_id).order('updated_at', { ascending: false });
    
    if (userError || !userData || userData.length === 0) {
        return NextResponse.json(apiResponse({
            data: null,
            error: userError?.message || 'User not found',
            message: 'Failed to fetch user data',
            success: false,
        }));
    }

    const userEmail = userData[0].email;
    const { data, error } = await supabaseAdmin
        .from('chat_sessions')
        .select('*')
        .eq('user_id', userEmail)
        .order('updated_at', { ascending: false });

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
