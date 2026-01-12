"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Layout } from "../components/iris/Layout";
import { GlassCard } from "../components/iris/GlassCard";
import { GlowBorderCard } from "../components/iris/GlowBorderCard";
import { useAuth } from "../contexts/AuthContext";
import { pageLoadAnimations } from "../animations";
import { GitBranch, ArrowRight, CheckCircle2, Zap, ShieldCheck } from "lucide-react";

export default function ConnectPipedrive() {
  const { user, loading: authLoading, loginWithPipedrive, isAuthenticated } = useAuth();
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {

    const checkStatus = async () => {
      try {
        const res = await fetch("/api/pipedrive/status", { credentials: "include" });
        const data = await res.json();

        if (data.connected) {
          router.replace("/pipelines"); // Auto-redirect if connected
        }
      } catch (err) {
        console.error("Pipedrive status check failed", err);
      } finally {
        setChecking(false);
      }
    };

    checkStatus();
  }, [mounted, authLoading, isAuthenticated, router]);

  if (!mounted || authLoading || checking) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto py-8 sm:py-12 px-4">
        {/* Header */}
        <div className={`text-center mb-12 ${pageLoadAnimations.header}`}>
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-accent/10 border border-accent/20 mb-6 shadow-xl shadow-accent/5">
            <GitBranch className="w-10 h-10 text-accent" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mb-4 tracking-tight">
            Connect Your <span className="text-accent">Pipedrive</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Authorized access is required to sync your sales pipelines, deals, and activities with Iris.
          </p>
        </div>

        {/* Main Card */}
        <div className={pageLoadAnimations.gridItem(0, 0.1, 0.1).className}>
          <GlowBorderCard>
            <GlassCard className="p-8 sm:p-12" hover={false}>
              <div className="grid md:grid-cols-2 gap-12 items-center">
                {/* Benefits */}
                <div className="space-y-6 text-left">
                  <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-accent" /> What you'll get:
                  </h3>
                  {[
                    "Real-time Pipeline Synchronization",
                    "Deal Value & Stage Tracking",
                    "Automated Activity Logging",
                    "Secure read-only API access",
                  ].map((b, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="mt-1 bg-green-500/10 rounded-full p-1">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      </div>
                      <span className="text-muted-foreground">{b}</span>
                    </div>
                  ))}
                </div>

                {/* Connect Button */}
                <div className="flex flex-col items-center justify-center p-6 bg-secondary/20 rounded-2xl border border-border/50">
                  <div className="mb-6 text-center">
                    <ShieldCheck className="w-12 h-12 text-accent mx-auto mb-2 opacity-50" />
                    <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
                      Secure Connection
                    </p>
                  </div>
                  <button
                    onClick={loginWithPipedrive}
                    className="group relative w-full flex items-center justify-center gap-3 bg-accent hover:bg-accent/90 text-white font-bold py-4 px-8 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-accent/25"
                  >
                    Login with Pipedrive
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                  <p className="mt-4 text-[10px] text-muted-foreground text-center">
                    By connecting, you agree to our terms of service and data privacy policy.
                  </p>
                </div>
              </div>
            </GlassCard>
          </GlowBorderCard>
        </div>

        {/* Footer */}
        <p className="text-center mt-12 text-sm text-muted-foreground flex items-center justify-center gap-2 opacity-60">
          Not using Pipedrive? 
          <a href="#" className="text-accent hover:underline">Request an integration</a>
        </p>
      </div>
    </Layout>
  );
}
