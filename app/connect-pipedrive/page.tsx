"use client";
import { useEffect, useState, useRef, Suspense } from "react"; // Added Suspense
import { useRouter, useSearchParams } from "next/navigation";
import { Layout } from "../components/iris/Layout";
import { useAuth } from "../contexts/AuthContext";
import { Loader2, GitBranch, ArrowRight } from "lucide-react";
import { toast } from "sonner";

// 1. Logic Component: Jahan searchParams aur auth logic hai
function ConnectPipedriveContent() {
  const { user, loading: authLoading, loginWithPipedrive, refreshUser, isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [checking, setChecking] = useState(true);
  const hasVerified = useRef(false);

  // Target path nikaalein ya default /pipelines par bhejien
  const returnTo = searchParams.get("returnTo") || "/pipelines";

  useEffect(() => {
    if (authLoading || !isAuthenticated || hasVerified.current) return;

    // Agar context mein pehle se true hai, foran redirect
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
          // Context refresh karein (ye ab cookie aur DB dono sync kar raha hai)
          const updated = await refreshUser();
          
          if (updated?.pipedrive_connected || data.connected) {
            toast.success("Connection verified!");
            router.push(returnTo); 
          }
        } else {
          setChecking(false);
        }
      } catch (err) {
        console.error("Verification error:", err);
        setChecking(false);
      }
    };

    verify();
  }, [authLoading, isAuthenticated, user?.pipedrive_connected, refreshUser, router, returnTo]);

  if (authLoading || checking) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-accent" />
        <p className="animate-pulse">Verifying Pipedrive connection...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-12 text-center animate-in fade-in zoom-in duration-300">
      <div className="w-20 h-20 bg-accent/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-accent/20">
        <GitBranch className="w-10 h-10 text-accent" />
      </div>
      <h1 className="text-4xl font-bold mb-4">Connect Pipedrive</h1>
      <p className="text-muted-foreground mb-8">Authorize Iris to access your Pipedrive data to continue.</p>
      <button 
        onClick={loginWithPipedrive} 
        className="bg-accent hover:bg-accent/90 text-white px-10 py-4 rounded-xl font-bold flex items-center gap-2 mx-auto transition-all hover:scale-105 active:scale-95 shadow-lg shadow-accent/20"
      >
        Login with Pipedrive <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
}

// 2. Default Export: Jo Suspense Boundary ke sath Content ko wrap karega
export default function ConnectPipedrive() {
  return (
    <Layout>
      <Suspense fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-accent" />
          <p>Loading connection settings...</p>
        </div>
      }>
        <ConnectPipedriveContent />
      </Suspense>
    </Layout>
  );
}