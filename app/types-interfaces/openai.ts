// src/types-interfaces/openai.ts

export type Message = {
    role: 'system' | 'user' | 'assistant';
    content: string;
};
