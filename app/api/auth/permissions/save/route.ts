// src\app\api\auth\permissions\save\route.ts
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';
import { apiResponse } from '@/app/api/utils/apiResponse';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { email, source, viewDataAllowed, manageDataAllowed } = body;

        if (!email || !source) {
            return NextResponse.json(
                apiResponse({
                    data: null,
                    error: 'Missing user email or source.',
                    message: 'Email and source are required.',
                    success: false,
                })
            );
        }

        const table = source === 'salesforce' ? 'salesforce_users' : 'google_users';

        const { data, error } = await supabaseAdmin
            .from(table)
            .update({
                view_data_allowed: viewDataAllowed,
                manage_data_allowed: manageDataAllowed,
            })
            .eq('email', email);

        if (error) {
            return NextResponse.json(
                apiResponse({
                    data: null,
                    error: error.message,
                    message: 'Failed to update permissions.',
                    success: false,
                })
            );
        }

        return NextResponse.json(
            apiResponse({
                data,
                error: null,
                message: 'Permissions updated successfully.',
                success: true,
            })
        );
    } catch (err: unknown) {
        return NextResponse.json(
            apiResponse({
                data: null,
                error: (err instanceof Error ? err.message : 'Unexpected error in user permissions'),
                message: 'Unexpected error while updating permissions.',
                success: false,
            })
        );
    }
}
