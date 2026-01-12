// src\app\api\auth\salesforce\callback\route.ts

import { NextResponse, NextRequest } from 'next/server';
import { handleSalesforceOAuthCallback } from '../../salesforce/controller';
import { apiResponse } from '@/app/api/utils/apiResponse';

export async function GET(req: NextRequest) {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const codeVerifier = req.cookies.get('sf-code-verifier')?.value;

    if (!code || !codeVerifier) {
        console.warn('Salesforce OAuth callback missing code or code verifier');
        return NextResponse.json(
            apiResponse({
                data: null,
                error: 'Authorization code not found.',
                message: 'Salesforce code missing.',
                success: false,
            })
        );
    }

    try {
        const result = await handleSalesforceOAuthCallback(code, codeVerifier!);

        const userRow = result.supabaseData?.[0];
        const viewAllowed = userRow?.view_data_allowed;
        const manageAllowed = userRow?.manage_data_allowed;

        const redirectUrl = viewAllowed && manageAllowed
            ? '/dashboard'
            : `/auth/permissions?email=${result.user.email}&source=salesforce`;

        const response = NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}${redirectUrl}`);
        response.cookies.set({
            name: 'iris-user',
            value: JSON.stringify({
                ...result.user,
                ...userRow,
            }),
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24, // 1 day
        });
        return response;
    } catch (err: unknown) {
        console.error('Salesforce OAuth Error:', err);

        return NextResponse.json(
            apiResponse({
                data: null,
                error: (err instanceof Error ? err.message : 'Unexpected error in Salesforce callback'),
                message: 'Salesforce callback failed.',
                success: false,
            })
        );
    }
}