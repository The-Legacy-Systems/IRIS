"use client";

import { useState, useEffect, useRef } from "react";
import { ChatMessage } from "../components/iris/ChatMessage";
import { IrisLogo } from "../components/iris/IrisLogo";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { ScrollArea } from "../components/ui/scroll-area";
import { cn } from "../lib/utils";
import { Layout } from "../components/iris/Layout";
import api from "../lib/api";
import { Send, Plus, MoreVertical, Mic, MicOff } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import PageLoader from "../components/PageLoader";
import { Toaster } from "sonner";

interface Conversation {
  id: string;
  title: string;
  preview: string;
  updated_at: string;
}

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: string;
}

export default function Chat() {
  const { user } = useAuth(); // Get user from auth context
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);


  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);


  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/ai/chat/history");
        const rows = Array.isArray(res.data?.data) ? res.data.data : [];

        const formatted = rows.map((c: any) => ({
          id: c.id || c.session_id,
          title: c.title || "Conversation",
          preview: c.preview || "",
          updated_at: c.updated_at,
        }));

        setConversations(formatted);

        if (formatted[0]?.id) {
          selectConversation(formatted[0].id);
        }
      } catch (e) {
        console.error("History load failed", e);
      } finally {
        setIsInitialLoading(false);
      }
    })();
  }, []);


  const selectConversation = async (id: string) => {
    if (!id) return;

    setSelectedConversation(id);
    setMessages([]);
    setLoading(true);

    try {
      const res = await api.get(`/ai/chat/messages?session_id=${id}`);
      const rows = Array.isArray(res.data?.data) ? res.data.data : [];

      setMessages(
        rows.map((m: any) => ({
          id: m.id,
          content: m.content,
          isUser: m.type === "user",
          timestamp: m.timestamp,
        }))
      );
    } catch (e) {
      console.error("Message load failed", e);
    } finally {
      setLoading(false);
    }
  };


  const handleCreateConversation = async () => {
    try {
      const res = await api.post("/ai/chat/session", {
        user_id: user?.id,
        title: `New Chat`,
      });

      console.log(res)

      const session = res.data?.data;
      if (!session?.id) return;

      const convo = {
        id: session.id,
        title: session.title,
        preview: session.preview || "",
        updated_at: session.created_at,
      };

      setConversations((prev) => [convo, ...prev]);
      setSelectedConversation(convo.id);
      setMessages([]);
    } catch (e) {
      console.error("Create failed", e);
    }
  };


  const handleSendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? message).trim();
    if (!text || !selectedConversation || loading) return;

    setMessage("");
    setLoading(true);

    const timestamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    setMessages((p) => [
      ...p,
      { id: `u-${Date.now()}`, content: text, isUser: true, timestamp },
      { id: "typing", content: "typing...", isUser: false, timestamp: "" },
    ]);

    try {
      const res = await api.post("/ai/chat/messages", {
        session_id: selectedConversation,
        type: "user",
        content: text,
      });

      const reply = res.data?.data?.reply || "No response";

      setMessages((p) =>
        p
          .filter((m) => m.id !== "typing")
          .concat({
            id: `a-${Date.now()}`,
            content: reply,
            isUser: false,
            timestamp,
          })
      );
    } catch (e) {
      console.error("Send failed", e);
      setMessages((p) => p.filter((m) => m.id !== "typing"));
    } finally {
      setLoading(false);
    }
  };


  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice not supported in this browser");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setIsListening(false);
      handleSendMessage(transcript);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognition.start();
  };

  return (
    <>
      <Layout fullWidth>
        <Toaster
          position="top-right"
          theme="dark"
          duration={2000}
          richColors
          expand={false}
          toastOptions={{
            style: {
              background: 'rgba(255, 255, 255, 0.03)',
              backdropFilter: 'blur(15px) saturate(180%)',
              WebkitBackdropFilter: 'blur(15px) saturate(180%)',
              border: '1px solid rgba(168, 85, 247, 0.2)',
              borderTop: '1px solid rgba(168, 85, 247, 0.4)',
              color: '#efeff1',
              fontSize: '13px',
              letterSpacing: '0.02em',
              borderRadius: '12px',
              boxShadow: '0 10px 30px -5px rgba(0, 0, 0, 0.5), 0 0 15px rgba(168, 85, 247, 0.1)',
              padding: '12px 20px',
            },
          }}
        />
        <div className="flex h-screen">

          {/* SIDEBAR */}
          <div className="hidden md:flex w-72 border-r flex-col">
            <div className="p-4 flex justify-between items-center">
              <h2>Conversations</h2>
              <Button size="icon" variant="ghost" onClick={handleCreateConversation}>
                <Plus />
              </Button>
            </div>

            <PageLoader isVisible={isInitialLoading} />
            <ScrollArea className="flex-1">
              {conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => selectConversation(c.id)}
                  className={cn(
                    "p-3 cursor-pointer",
                    selectedConversation === c.id && "bg-primary/10"
                  )}
                >
                  <div className="font-medium">{c.title}</div>
                  <div className="text-xs text-muted-foreground">{c.preview}</div>
                </div>
              ))}
            </ScrollArea>
          </div>

          {/* CHAT */}
          <div className="flex-1 flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <div className="flex items-center gap-2">
                <IrisLogo size="sm" />
                <span>IRIS</span>
              </div>
              <Button size="icon" variant="ghost">
                <MoreVertical />
              </Button>
            </div>

            <ScrollArea className="flex-1 p-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn("max-w-[85%]", m.isUser ? "ml-auto" : "mr-auto")}
                >
                  <ChatMessage {...m} />
                </div>
              ))}
              <div ref={scrollRef} />
            </ScrollArea>

            {/* INPUT */}
            <div className="p-4 border-t flex gap-2">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder="Type a message..."
              />

              <Button
                size="icon"
                variant={isListening ? "destructive" : "outline"}
                onClick={toggleListening}
                className={cn(isListening && "animate-pulse")}
              >
                {isListening ? <MicOff /> : <Mic />}
              </Button>

              <Button onClick={() => handleSendMessage()} disabled={loading}>
                <Send />
              </Button>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
}
