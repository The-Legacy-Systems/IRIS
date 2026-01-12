// src\services\logAgentActivity.ts

import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';
import { AgentInput, AgentOutput } from '@/app/api/ai/agent/types';

export async function logAgentActivity(
    input: AgentInput,
    output: AgentOutput
) {
    const { userId, prompt } = input;
    const { reply, handledBy, success } = output;

    await supabaseAdmin.from('agent_logs').insert([
        {
            user_id: userId,
            prompt,
            reply,
            handled_by: handledBy,
            success,
        },
    ]);
}
