"use client";

import { Button } from "../components/ui/button";
import { IrisLogo } from "../components/iris/IrisLogo";
import { GlassCard } from "../components/iris/GlassCard";
import { GlowBorderCard } from "../components/iris/GlowBorderCard";
import { useScrollReveal, scrollRevealAnimations } from "../animations";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../contexts/AuthContext";
import {
  MessageSquare,
  Mic,
  Mail,
  FileText,
  Database,
  Zap,
  ArrowRight,
  Sparkles
} from "lucide-react";
import Link from "next/link";
import { Toaster } from "sonner";

const features = [
  {
    icon: MessageSquare,
    title: "Intelligent Chat",
    description: "Natural conversations powered by advanced AI to help manage your work",
  },
  {
    icon: Mic,
    title: "Voice Commands",
    description: "Hands-free interaction with real-time voice processing",
  },
  {
    icon: Mail,
    title: "Email Management",
    description: "Seamlessly manage your Gmail inbox and compose messages",
  },
  {
    icon: FileText,
    title: "Document Control",
    description: "Create, edit and organize Google Docs and Sheets",
  },
  {
    icon: Database,
    title: "CRM Integration",
    description: "Full Pipedrive integration for deals, contacts and activities",
  },
  {
    icon: Zap,
    title: "Task Automation",
    description: "Automate repetitive tasks and boost your productivity",
  },
];

export default function Landing() {
  const featuresReveal = useScrollReveal({ threshold: 0.2 });
  const ctaReveal = useScrollReveal({ threshold: 0.2 });
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();

const handleActionClick = (e: React.MouseEvent) => {
  e.preventDefault(); 

  if (loading) return;

  if (isAuthenticated) {
    router.push("/dashboard");
  } else {
    router.push("/login");
  }
};

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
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
      {/* Background effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-0 w-[600px] h-[400px] bg-accent/5 rounded-full blur-3xl" />

      {/* Animated Background Orbs - Full Page */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[20%] left-[15%] w-[600px] h-[600px] bg-primary/30 rounded-full blur-3xl animate-orb-1"></div>

        <div className="absolute top-[25%] right-[15%] w-[700px] h-[700px] bg-accent/30 rounded-full blur-3xl animate-orb-2"></div>

        <div className="absolute bottom-[25%] left-[25%] w-[550px] h-[550px] bg-primary/25 rounded-full blur-3xl animate-orb-3"></div>

        <div className="absolute bottom-[30%] right-[25%] w-[500px] h-[500px] bg-accent/25 rounded-full blur-3xl animate-orb-4"></div>
      </div>

      {/* Hero Section with Header */}
      <section className="relative z-10 min-h-screen overflow-hidden">

        {/* Header */}
        <header className="relative z-10 px-4 sm:px-6 py-4">
          <nav className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <IrisLogo size="sm" />
              <span className="font-display text-lg sm:text-xl font-bold text-gradient">IRIS</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
                <Button onClick={handleActionClick} size="sm" className="iris-glow-sm transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-primary/50 active:scale-95 sm:text-base text-sm">
                  Get Started
                  <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 ml-1 sm:ml-2 transition-transform group-hover:translate-x-1" />
                </Button>
            </div>
          </nav>
        </header>

        {/* Hero Content */}
        <div className="relative z-10 px-4 sm:px-6 flex items-center justify-center" style={{ minHeight: 'calc(100vh - 80px)' }}>
          <div className="max-w-7xl mx-auto text-center w-full py-8 sm:py-12 relative z-10">
            <div className="flex justify-center mb-6 sm:mb-8">
              <IrisLogo size="xl" />
            </div>

            <h1 className="font-display text-3xl sm:text-5xl md:text-7xl font-bold mb-4 sm:mb-6 text-gradient px-2" style={{ lineHeight: '1.2', paddingBottom: '0.1em' }}>
              IRIS AI Agent
            </h1>

            <p className="text-base sm:text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto mb-6 sm:mb-10 animate-fade-in px-4" style={{ animationDelay: "0.1s" }}>
              Your intelligent assistant that seamlessly integrates with Google Workspace
              and Pipedrive to supercharge your productivity
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 animate-fade-in px-4" style={{ animationDelay: "0.2s" }}>
                <Button onClick={handleActionClick} size="lg" className="iris-glow text-base sm:text-lg px-6 sm:px-8 py-4 sm:py-6 group transition-all duration-300 hover:scale-110 hover:shadow-2xl hover:shadow-primary/60 active:scale-95 w-full sm:w-auto">
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 mr-2 group-hover:animate-pulse group-hover:rotate-12 transition-transform" />
                  Start Using IRIS
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 ml-2 group-hover:translate-x-2 transition-transform" />
                </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section
        ref={featuresReveal.elementRef}
        className={`relative z-10 px-4 sm:px-6 pb-16 sm:pb-32 ${scrollRevealAnimations.slideUp(featuresReveal.isVisible)}`}
      >
        <div className="max-w-7xl mx-auto">
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-8 sm:mb-12 px-4">
            <span className="text-gradient">Powerful</span> Capabilities
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {features.map((feature, index) => (
              <GlowBorderCard key={feature.title}>
                <GlassCard className="group h-full">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 border border-primary/30 group-hover:iris-glow-sm transition-all duration-300">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-display text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </GlassCard>
              </GlowBorderCard>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section
        ref={ctaReveal.elementRef}
        className={`relative z-10 px-4 sm:px-6 pb-12 sm:pb-20 overflow-visible ${scrollRevealAnimations.slideUp(ctaReveal.isVisible)}`}
      >
        <div className="max-w-4xl mx-auto overflow-visible">
          <GlowBorderCard>
            <GlassCard className="text-center py-8 sm:py-12 px-4 sm:px-8" glowColor="none" hover={false}>
              <h2 className="font-display text-2xl sm:text-3xl font-bold mb-3 sm:mb-4 px-2">
                Ready to Transform Your Workflow?
              </h2>
              <p className="text-muted-foreground text-base sm:text-lg mb-6 sm:mb-8 max-w-2xl mx-auto px-2">
                Join thousands of professionals who trust IRIS to manage their daily tasks,
                communications, and CRM activities.
              </p>
                <Button onClick={handleActionClick} size="lg" className="iris-glow group transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-accent/60 active:scale-95 w-full sm:w-auto">
                  Get Started Free
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
            </GlassCard>
          </GlowBorderCard>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 px-4 sm:px-6 py-6 sm:py-8 border-t border-border/50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <IrisLogo size="sm" />
            <span className="font-display text-sm font-bold text-gradient">IRIS</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground text-center">
            © 2024 IRIS AI. All rights reserved.
          </p>
          <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="hover:text-foreground transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
