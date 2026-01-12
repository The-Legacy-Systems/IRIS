// src\types-interfaces\chats.ts

export interface ChatMessage {
    id: string;
    type: 'user' | 'ai';
    content: string;
    timestamp: string;
}

export interface ChatSession {
    id: string;
    title: string;
    updated_at: string;
    preview: string;
}