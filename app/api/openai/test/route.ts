// src/app/api/openai/test/route.ts

import { NextResponse } from 'next/server';
import { apiResponse } from '@/app/api/utils/apiResponse';
import { handleOpenAiTest } from './controller';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const prompt = body.prompt as string;

        if (!prompt) {
            return NextResponse.json(
                apiResponse({
                    data: null,
                    error: 'Prompt is required.',
                    message: 'No prompt provided for OpenAI test.',
                    success: false,
                })
            );
        }

        const result = await handleOpenAiTest(prompt);

        return NextResponse.json(
            apiResponse({
                data: result,
                error: null,
                message: 'OpenAI test successful.',
                success: true,
            })
        );
    } catch (err: unknown) {
        console.error('OpenAI Test API Error:', err);

        return NextResponse.json(
            apiResponse({
                data: null,
                error: (err instanceof Error ? err.message : 'OpenAI test failed.'),
                message: 'OpenAI test encountered an error.',
                success: false,
            })
        );
    }
}
