// src\app\api\auth\google\permissions\route.ts

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';
import { cookies } from 'next/headers';

export async function GET(req: NextRequest) {
    const service = req.nextUrl.searchParams.get('service');

    if (!service) {
        return NextResponse.json({
            success: false,
            message: 'Service parameter is missing',
        });
    }

    let scope = '';

    switch (service) {
        case 'drive':
            scope = [
                'https://www.googleapis.com/auth/drive.metadata.readonly',
                'https://www.googleapis.com/auth/userinfo.email',
                'https://www.googleapis.com/auth/userinfo.profile',
                'openid',
            ].join(' ');
            break;
        case 'calendar':
            scope = [
                'https://www.googleapis.com/auth/calendar.readonly',
                'https://www.googleapis.com/auth/userinfo.email',
                'https://www.googleapis.com/auth/userinfo.profile',
                'openid',
            ].join(' ');
            break;
        case 'gmail':
            scope = [
                'https://www.googleapis.com/auth/gmail.readonly',
                'https://www.googleapis.com/auth/userinfo.email',
                'https://www.googleapis.com/auth/userinfo.profile',
                'openid',
            ].join(' ');
            break;
        default:
            return NextResponse.json({
                success: false,
                message: 'Invalid service',
            });
    }

    const googleAuthEndpoint = 'https://accounts.google.com/o/oauth2/v2/auth';

    const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
        response_type: 'code',
        scope,
        access_type: 'offline',
        prompt: 'consent',
        state: service,
    });

    return NextResponse.redirect(`${googleAuthEndpoint}?${params.toString()}`);
}

export async function POST(req: NextRequest) {
    try {
        const { service } = await req.json();
        const cookieStore = await cookies();
        const irisUserCookie = cookieStore.get('iris-user');

        if (!irisUserCookie) {
            return NextResponse.json({
                success: false,
                message: 'No iris-user cookie found',
            });
        }

        const user = JSON.parse(irisUserCookie.value);

        const updateData: Record<string, boolean> = {};

        if (service === 'drive') updateData.drive_connected = false;
        if (service === 'calendar') updateData.calendar_connected = false;
        if (service === 'gmail') updateData.gmail_connected = false;

        if (Object.keys(updateData).length === 0) {
            return NextResponse.json({
                success: false,
                message: 'Invalid service',
            });
        }

        // Update DB
        const { error: updateError } = await supabaseAdmin
            .from('google_users')
            .update(updateData)
            .eq('email', user.email);

        if (updateError) {
            console.error('[Disconnect Error]', updateError);
            return NextResponse.json({
                success: false,
                message: 'Failed to update user',
            });
        }

        // Fetch updated user
        const { data: updatedUser, error: fetchError } = await supabaseAdmin
            .from('google_users')
            .select('*')
            .eq('email', user.email)
            .single();

        if (fetchError || !updatedUser) {
            console.error('[Fetch After Update Error]', fetchError);
            return NextResponse.json({
                success: false,
                message: 'Failed to fetch updated user after disconnect',
            });
        }

        // Create response first
        const response = NextResponse.json({
            success: true,
            message: 'Service disconnected successfully',
        });

        // Update cookie
        response.cookies.set({
            name: 'iris-user',
            value: JSON.stringify({
                ...updatedUser,
            }),
            httpOnly: true,
            secure: true,
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24, // 1 day
        });

        return response;
    } catch (err) {
        console.error('[Disconnect API Error]', err);
        return NextResponse.json({
            success: false,
            message: 'Unexpected error',
        });
    }
}