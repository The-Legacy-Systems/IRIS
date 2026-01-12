// src/app/api/openai/test/controller.ts
import { callOpenAi } from '../../../services/openaiService';
import { Message } from '../../../types-interfaces/openai';

export async function handleOpenAiTest(prompt: string) {
    const messages: Message[] = [{ role: 'user', content: prompt }];
    const reply = await callOpenAi(messages);
    return { reply };
}