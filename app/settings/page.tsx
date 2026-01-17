"use client"

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Layout } from "../components/iris/Layout";
import { pageLoadAnimations } from '../animations';
import { useScrollReveal } from '../animations/useScrollReveal';
import { GlassCard } from "../components/iris/GlassCard";
import { GlowBorderCard } from "../components/iris/GlowBorderCard";
import { IrisLogo } from "../components/iris/IrisLogo";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Switch } from "../components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { User, Bot, Link2, Bell, Shield, Camera, Check, LogOut } from "lucide-react";
import { cn } from "../lib/utils";
import api from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { toast, Toaster } from "sonner";

function SettingsSectionWithReveal({ children, index }: { children: React.ReactNode, index: number }) {
  const { elementRef, isVisible } = useScrollReveal({
    threshold: 0.1,
    triggerOnce: true,
  });

  return (
    <div
      ref={elementRef}
      className={cn(
        "transition-all duration-500 ease-out will-change-transform",
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      )}
      style={{ transitionDelay: `${index * 50}ms` }}
    >
      {children}
    </div>
  );
}

export default function Settings() {
  const { user, logout } = useAuth();

  // States
  const [userName, setUserName] = useState("");
  const [agentName, setAgentName] = useState("");
  const [email, setEmail] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [notificationsPrefs, setNotificationsPrefs] = useState<any[]>([]);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingAgent, setIsSavingAgent] = useState(false);
  const [isInitialLoaded, setIsInitialLoaded] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Connected Accounts Logic
  const connectedAccounts = useMemo(() => [
    { 
      name: "Google Account", 
      email: user?.email, 
      connected: true, 
      color: "text-blue-500" 
    },
    ...(user?.pipedrive_connected ? [{
      name: "Pipedrive CRM",
      email: "Connected via OAuth",
      connected: true,
      color: "text-orange-500"
    }] : [])
  ], [user?.email, user?.pipedrive_connected]);

  // 2. RESTORED: Backend Fetch Logic
  useEffect(() => {
    let isMounted = true;
    if (!user?.id || isInitialLoaded) return;

    const fetchSettings = async () => {
      try {
        const res = await api.get("/profilesetting");
        if (!isMounted) return;

        const data = res.data;
        // Batching state updates to save CPU
        setUserName(data.name || user?.name || "");
        setEmail(data.email || user?.email || "");
        setAgentName(data.agent_name || "");
        setAvatar(data.avatarUrl || user?.picture || null);

        if (data.notificationsPrefs?.length > 0) {
          setNotificationsPrefs(data.notificationsPrefs);
        } else {
          setNotificationsPrefs([
            { label: "Email Notifications", description: "Receive updates via email", enabled: true },
            { label: "Push Notifications", description: "Receive alerts on your device", enabled: false }
          ]);
        }
        setIsInitialLoaded(true);
      } catch (err) {
        if (isMounted) console.error("Error fetching settings:", err);
      }
    };

    fetchSettings();
    return () => { isMounted = false; };
  }, [user?.id, isInitialLoaded, user?.name, user?.picture]);

  // 3. RESTORED: Action Handlers (API Calls)
  const saveProfile = useCallback(async () => {
    setIsSaving(true);
    try {
      await api.put(`/profilesetting`, { name: userName, email, avatar });
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error("Error updating profile");
    } finally {
      setIsSaving(false);
    }
  }, [userName, email, avatar]);

  const saveAgentName = useCallback(async () => {
    setIsSavingAgent(true);
    try {
      console.log(agentName)
      await api.put("/profilesetting", { agent_name: agentName });
      
      toast.success("AI Agent name updated!");
    } catch (err) {
      toast.error("Error updating agent name");
    } finally {
      setIsSavingAgent(false);
    }
  }, [agentName]);

  const toggleNotification = async (label: string, value: boolean) => {
    // Optimistic Update
    setNotificationsPrefs(prev =>
      prev.map(n => n.label === label ? { ...n, enabled: value } : n)
    );

    try {
      await api.put("/profilesetting", {
        notificationUpdate: { label, enabled: value }
      });
      toast.success("Notification updated");
    } catch (err) {
      toast.error("Failed to update preference");
      // Rollback on error
      setNotificationsPrefs(prev =>
        prev.map(n => n.label === label ? { ...n, enabled: !value } : n)
      );
    }
  };

  return (
    <Layout>
      <Toaster position="top-right" theme="dark" richColors />

      <div className={`mb-8 ${pageLoadAnimations.header}`}>
        <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground">Manage your account and preferences</p>
      </div>

      <div className="space-y-6 max-w-5xl">
        {/* Profile Section */}
        <SettingsSectionWithReveal index={0}>
          <GlowBorderCard>
            <GlassCard className="p-6" hover={false}>
              <div className="flex items-center gap-2 mb-6">
                <User className="w-5 h-5 text-primary" />
                <h2 className="font-display text-lg font-semibold">Profile</h2>
              </div>
              <div className="flex flex-col md:flex-row gap-8">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative group">
                    <Avatar className="w-24 h-24 border-2 border-primary/30">
                      <AvatarImage src={avatar || ""} alt={userName} referrerPolicy="no-referrer" />
                      <AvatarFallback className="bg-secondary text-2xl">{userName ? userName[0] : <User />}</AvatarFallback>
                    </Avatar>
                    {/* <Button 
                      size="icon" 
                      className="absolute bottom-0 right-0 w-8 h-8 rounded-full shadow-lg"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera className="w-4 h-4" />
                    </Button> */}
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => setAvatar(reader.result as string);
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </div>
                </div>

                <div className="flex-1 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Full Name</Label>
                      <Input 
                        value={userName} 
                        onChange={(e) => setUserName(e.target.value)} 
                        className="bg-secondary/30"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <Input value={email} readOnly className="opacity-60 cursor-not-allowed bg-secondary/10" />
                    </div>
                  </div>
                  <Button onClick={saveProfile} disabled={isSaving}>
                    {isSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            </GlassCard>
          </GlowBorderCard>
        </SettingsSectionWithReveal>

        {/* AI Agent Section */}
        <SettingsSectionWithReveal index={1}>
          <GlowBorderCard>
            <GlassCard className="p-6" hover={false}>
              <div className="flex items-center gap-2 mb-6">
                <Bot className="w-5 h-5 text-accent" />
                <h2 className="font-display text-lg font-semibold">AI Agent</h2>
              </div>
              <div className="flex items-center gap-6">
                <IrisLogo size="lg" />
                <div className="flex-1 space-y-4">
                  <div className="max-w-xs space-y-2">
                    <Label>Agent Name</Label>
                    <Input 
                      value={agentName} 
                      onChange={(e) => setAgentName(e.target.value)}
                      placeholder="Name your agent"
                    />
                  </div>
                  <Button onClick={saveAgentName} disabled={isSavingAgent}>
                    {isSavingAgent ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>
            </GlassCard>
          </GlowBorderCard>
        </SettingsSectionWithReveal>

        {/* Connected Accounts */}
        <SettingsSectionWithReveal index={2}>
          <GlassCard className="p-6" hover={false}>
            <div className="flex items-center gap-2 mb-6">
              <Link2 className="w-5 h-5 text-iris-success" />
              <h2 className="font-display text-lg font-semibold">Connected Accounts</h2>
            </div>
            <div className="space-y-3">
              {connectedAccounts.map((account, index) => (
                <div key={index} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center border border-green-500/20">
                      <Check className="w-5 h-5 text-green-500" />
                    </div>
                    <div>
                      <p className={cn("font-medium", account.color)}>{account.name}</p>
                      <p className="text-sm text-muted-foreground">{account.email}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </SettingsSectionWithReveal>

        {/* Notifications */}
        <SettingsSectionWithReveal index={3}>
          <GlassCard className="p-6" hover={false}>
            <div className="flex items-center gap-2 mb-6">
              <Bell className="w-5 h-5 text-yellow-500" />
              <h2 className="font-display text-lg font-semibold">Notifications</h2>
            </div>
            <div className="space-y-3">
              {notificationsPrefs.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10">
                  <div>
                    <p className="font-medium text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                  <Switch checked={item.enabled} onCheckedChange={(val) => toggleNotification(item.label, val)} />
                </div>
              ))}
            </div>
          </GlassCard>
        </SettingsSectionWithReveal>

        {/* Sign Out */}
        <SettingsSectionWithReveal index={4}>
          <div className="p-6 rounded-2xl border border-destructive/20 bg-destructive/5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <p className="font-semibold">Sign Out</p>
                <p className="text-sm text-muted-foreground">Log out from your current session</p>
              </div>
            </div>
            <Button variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive hover:text-white" onClick={logout}>
              <LogOut className="w-4 h-4 mr-2" /> Logout
            </Button>
          </div>
        </SettingsSectionWithReveal>
      </div>
    </Layout>
  );
}