// src\app\api\ai\agent\types.ts
export type AgentInput = {
    context?: string;
    userId: string;
    prompt: string;
    mode?: 'text' | 'voice';
  sessionId?: string;
};

export type AgentOutput = {
    reply: string;
    handledBy: 'google' | 'fallback' | 'openai' | 'pipedrive' | 'salesforce';
    success: boolean;
};

export type SalesforceTokenData = {
    id: string;
    access_token: string;
    refresh_token?: string;
    instance_url?: string;
}
