"use client";
import { useAuth } from "./AuthContext";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export const PipedriveGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, loading, refreshUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [verifying, setVerifying] = useState(true);

  useEffect(() => {
    const check = async () => {
      if (loading) return;

      if (!user) {
        router.replace("/login");
        return;
      }

      if (user.pipedrive_connected === false) {
        const fresh = await refreshUser();
        if (!fresh?.pipedrive_connected && pathname !== "/connect-pipedrive") {
          // ✅ CURRENT PATH SAATH BHEJEIN
          router.replace(`/connect-pipedrive?returnTo=${encodeURIComponent(pathname)}`);
          return;
        }
      }
      setVerifying(false);
    };
    check();
  }, [user?.pipedrive_connected, loading, pathname, refreshUser, router]);

  if (loading || verifying) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <Loader2 className="w-10 h-10 animate-spin text-accent mb-4" />
        <p className="text-muted-foreground animate-pulse">Checking Access...</p>
      </div>
    );
  }

  return <>{children}</>;
};