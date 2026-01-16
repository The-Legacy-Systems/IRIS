"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import { IrisLogo } from "../components/iris/IrisLogo";
import { GlassCard } from "../components/iris/GlassCard";
// Auth Context ko import kiya
import { useAuth } from "../contexts/AuthContext";
import { Toaster } from "sonner";

export default function Login() {
  const [consent, setConsent] = useState<boolean>(false);
  const router = useRouter();

  // Auth context se functions nikale
  const { loginWithGoogle, loginWithPipedrive, isAuthenticated, loading } = useAuth();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, loading, router]);

  const handleGoogleSignIn = (): void => {
    if (!consent) return;
    // Backend OAuth flow trigger karega
    loginWithGoogle();
  };

  const handlePipedriveSignIn = (): void => {
    if (!consent) return;
    // Backend Pipedrive flow trigger karega
    loginWithPipedrive();
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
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
      {/* Background effects - NO CHANGE */}
      <div className="absolute inset-0 bg-grid-pattern opacity-20" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-accent/5 rounded-full blur-3xl" />

      <div className="relative z-10 w-full max-w-md animate-in fade-in duration-500">
        {/* Back to home - NO CHANGE */}
        <Link
          href="/"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6 sm:mb-8 transition-colors"
        >
          ← Back to home
        </Link>

        <GlassCard className="text-center" glowColor="primary">
          {/* Logo - NO CHANGE */}
          <div className="flex justify-center mb-4 sm:mb-6">
            <IrisLogo size="lg" />
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2">
            Welcome to <span className="text-gradient">IRIS</span>
          </h1>
          <p className="text-muted-foreground mb-6 sm:mb-8 text-sm sm:text-base">
            Sign in to access your AI-powered assistant
          </p>

          {/* Sign In Options - Integrated with Logic */}
          <div className="space-y-3 sm:space-y-4 mb-6">
            <Button
              variant="outline"
              size="lg"
              className="w-full justify-start gap-2 sm:gap-3 h-12 sm:h-14 text-left border-border/50 hover:border-primary/50 hover:bg-secondary/50 text-sm sm:text-base"
              onClick={handleGoogleSignIn}
              disabled={!consent || loading} // loading state handle kari
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <div>
                <div className="font-medium">Continue with Google</div>
                <div className="text-xs text-muted-foreground">Gmail, Docs, Sheets, Drive, Tasks</div>
              </div>
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="w-full justify-start gap-2 sm:gap-3 h-12 sm:h-14 text-left border-border/50 hover:border-accent/50 hover:bg-secondary/50 text-sm sm:text-base"
              onClick={handlePipedriveSignIn}
              disabled={!consent || loading} // loading state handle kari
            >
              <div className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-accent/20 flex items-center justify-center flex-shrink-0">
                <span className="text-accent font-bold text-xs">P</span>
              </div>
              <div className="min-w-0">
                <div className="font-medium truncate">Continue with Pipedrive</div>
                <div className="text-xs text-muted-foreground truncate">Deals, Contacts, Activities</div>
              </div>
            </Button>
          </div>

          {/* Consent Checkbox - NO CHANGE */}
          <div className="flex items-start gap-2 sm:gap-3 text-left p-3 sm:p-4 rounded-lg bg-secondary/30 border border-border/50 mb-4 sm:mb-6">
            <Checkbox
              id="consent"
              checked={consent}
              onCheckedChange={(checked: boolean) => setConsent(checked as boolean)}
              className="mt-0.5 border-primary/50 data-[state=checked]:bg-primary data-[state=checked]:border-primary flex-shrink-0"
            />
            <label htmlFor="consent" className="text-xs sm:text-sm text-muted-foreground cursor-pointer leading-relaxed">
              I consent to IRIS viewing and managing my personal data, including
              emails, documents, and CRM information to provide AI-powered assistance.
            </label>
          </div>

          {/* Terms - NO CHANGE */}
          <div className="text-xs text-muted-foreground px-2">
            By signing in, you agree to our{" "}
            <Link href="/terms" className="text-primary hover:underline">Terms of Service</Link>
            {" "}and{" "}
            <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}