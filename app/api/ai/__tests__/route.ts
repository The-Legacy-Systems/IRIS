// src\app\api\ai\__tests__\route.ts

import { NextResponse } from 'next/server';
import { handleAgentTask } from '../agent/controller';

const prompts = [
    "What's my next meeting on Google Calendar?",
    "Please check my Gmail",
    "Create a new lead in Salesforce",
    "What are your capabilities?",
    "Remind me to follow up tomorrow"
];

export async function GET() {
    const userId = 'sim_user_001';
    const results = [];

    for (const prompt of prompts) {
        const result = await handleAgentTask({ userId, prompt });

        results.push({
            prompt,
            handledBy: result.handledBy,
            success: result.success,
            reply: result.reply,
        });
    }

    return NextResponse.json({
        success: true,
        message: 'Simulation executed successfully.',
        data: results,
    });
}
