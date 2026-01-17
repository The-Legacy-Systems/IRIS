"use client";

import { Layout } from "../components/iris/Layout";
import { pageLoadAnimations } from '../animations';
import { useScrollReveal } from '../animations/useScrollReveal';
import { NotificationItem } from "../components/iris/NotificationItem";
import { GlassCard } from "../components/iris/GlassCard";
import { GlowBorderCard } from "../components/iris/GlowBorderCard";
import { Button } from "../components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { ScrollArea } from "../components/ui/scroll-area";
import { Bell, Mail, TrendingUp, Calendar, CheckSquare, Settings, CheckCheck } from "lucide-react";
import { useState, useEffect } from "react";
import api from "../lib/api";
import { Toaster } from "sonner";

// Notification interface
interface Notification {
  id: string;
  icon?: "mail" | "bell" | "deal" | "calendar" | "task"; // optional, we will fallback
  title: string;
  message: string;
  created_at: string;
  priority: "info" | "deal" | "warning" | "success";
  read: boolean;
  source: string;
  user_email: string;
}

// Map icon type to React component
const iconMap = {
  mail: Mail,
  bell: Bell,
  deal: TrendingUp,
  calendar: Calendar,
  task: CheckSquare,
};

// Notification wrapper with scroll reveal
function NotificationWithReveal({ notification, index }: { notification: Notification, index: number }) {
  const { elementRef, isVisible } = useScrollReveal({
    threshold: 0.3,
    rootMargin: '0px',
    triggerOnce: false,
  });

  // Determine icon based on source / type
  let iconKey: keyof typeof iconMap = "bell";
  if (notification.source === "google") iconKey = "mail";
  if (notification.priority === "deal") iconKey = "deal";
  if (notification.source === "calendar") iconKey = "calendar";

  const Icon = iconMap[iconKey] || Bell;

  return (
    <div
      ref={elementRef}
      className="transition-all duration-500 ease-out"
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? 'translateY(0)' : 'translateY(20px)',
        transitionDelay: isVisible ? `${index * 30}ms` : '0ms',
      }}
    >
      <NotificationItem
        title={notification.title}
        description={notification.message}
        time={new Date(notification.created_at).toLocaleString()}
        type={notification.priority}
        read={notification.read}
        icon={Icon}
      />
    </div>
  );
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch notifications from backend
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await api.get("/notifications");
        // normalize notifications: add read if missing
        const normalized = res.data.data.map((n: any) => ({
          ...n,
          read: n.read ?? false,
        }));
        setNotifications(normalized);
      } catch (error) {
        console.error("Error fetching notifications:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  // Mark all notifications as read
  const markAllRead = async () => {
    try {
      await api.post("/notifications/read-all"); // backend endpoint
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error("Error marking all read:", error);
    }
  };

  return (
    <Layout>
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
      {/* Header */}
      <div className={`mb-6 sm:mb-8 ${pageLoadAnimations.header}`}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2">Notifications</h1>
            <p className="text-muted-foreground">
              You have <span className="text-primary font-semibold">{unreadCount} unread</span> notifications
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="gap-2 border-border/50" onClick={markAllRead}>
              <CheckCheck className="w-4 h-4" /> Mark all read
            </Button>
            {/* <Button variant="ghost" size="icon">
              <Settings className="w-5 h-5" />
            </Button> */}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="all" className={pageLoadAnimations.headerWithDelay(1)}>
        <TabsList className="bg-secondary/50 border border-border/50 mb-6">
          <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">All</TabsTrigger>
          <TabsTrigger value="unread" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Unread ({unreadCount})</TabsTrigger>
          <TabsTrigger value="deals" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Deals</TabsTrigger>
          <TabsTrigger value="emails" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Emails</TabsTrigger>
        </TabsList>

        {["all", "unread", "deals", "emails"].map(tab => (
          <TabsContent key={tab} value={tab} className="h-full">
            <GlowBorderCard>
              <GlassCard className={`h-full p-2 ${pageLoadAnimations.headerWithDelay(2)}`} hover={false}>
                <ScrollArea className="h-[600px] scrollbar-glow smooth-scroll">
                  <div className="space-y-1 pr-4">
                    {loading ? (
                      <p className="text-xs text-muted-foreground p-2 animate-pulse">Loading notifications...</p>
                    ) : notifications
                      .filter(n => {
                        if (tab === "unread") return !n.read;
                        if (tab === "deals") return n.priority === "deal";
                        if (tab === "emails") return n.source === "google";
                        return true;
                      })
                      .map((notification, index) => (
                        <NotificationWithReveal key={notification.id} notification={notification} index={index} />
                      ))}
                  </div>
                </ScrollArea>
              </GlassCard>
            </GlowBorderCard>
          </TabsContent>
        ))}
      </Tabs>
    </Layout>
  );
}
