"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation"; // Added useSearchParams
import { Layout } from "../components/iris/Layout";
import { useAuth } from "../contexts/AuthContext";
import { Loader2, GitBranch, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export default function ConnectPipedrive() {
  const { user, loading: authLoading, loginWithPipedrive, refreshUser, isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [checking, setChecking] = useState(true);
  const hasVerified = useRef(false);

  // ✅ GET THE TARGET PATH (Default to /pipelines if none found)
  const returnTo = searchParams.get("returnTo") || "/pipelines";

  useEffect(() => {
    if (authLoading || !isAuthenticated || hasVerified.current) return;

    if (user?.pipedrive_connected) {
      router.replace(returnTo);
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch(`/api/pipedrive/status?t=${Date.now()}`, { credentials: "include" });
        const data = await res.json();
        
        if (data.connected) {
          hasVerified.current = true;
          const updated = await refreshUser();
          
          if (updated?.pipedrive_connected || data.connected) {
            toast.success("Connection verified!");
            router.push(returnTo); // ✅ REDIRECT TO ORIGINAL PAGE
          }
        } else {
          setChecking(false);
        }
      } catch (err) {
        setChecking(false);
      }
    };

    verify();
  }, [authLoading, isAuthenticated, user?.pipedrive_connected, refreshUser, router, returnTo]);

  if (authLoading || checking) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-accent" />
          <p>Verifying Pipedrive connection...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto py-12 text-center">
        <div className="w-20 h-20 bg-accent/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-accent/20">
          <GitBranch className="w-10 h-10 text-accent" />
        </div>
        <h1 className="text-4xl font-bold mb-4">Connect Pipedrive</h1>
        <p className="text-muted-foreground mb-8">Authorize Iris to access your data to continue.</p>
        <button 
          onClick={loginWithPipedrive} 
          className="bg-accent hover:bg-accent/90 text-white px-10 py-4 rounded-xl font-bold flex items-center gap-2 mx-auto transition-transform hover:scale-105"
        >
          Login with Pipedrive <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </Layout>
  );
}