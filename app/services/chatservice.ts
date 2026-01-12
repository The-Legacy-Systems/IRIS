// src/services/chatService.ts
import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';

export async function createChatSession(userId: string, title = 'New Chat') {
    const { data, error } = await supabaseAdmin
        .from('chat_sessions')
        .insert([{ user_id: userId, title }])
        .select()
        .single();

    if (error) throw new Error(error.message);
    return data;
}

export async function fetchUserSessions(userId: string) {
    const { data, error } = await supabaseAdmin
        .from('chat_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
}

export async function fetchSessionMessages(sessionId: string) {
    const { data, error } = await supabaseAdmin
        .from('chat_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('timestamp', { ascending: true });

    if (error) throw new Error(error.message);
    return data;
}

export async function saveChatMessage(sessionId: string, sender: 'user' | 'ai', content: string) {
    const { data, error } = await supabaseAdmin
        .from('chat_messages')
        .insert([{ session_id: sessionId, sender, content }]);

    if (error) throw new Error(error.message);
    return data;
}
