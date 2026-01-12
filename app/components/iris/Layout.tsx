"use client"; // Client component directive

import { ReactNode, useState, useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { AnimatedBackground } from "./AnimatedBackground";
import { cn } from "../../lib/utils";

interface LayoutProps {
    children: ReactNode;
    className?: string;
    fullWidth?: boolean;
}

export function Layout({ children, className, fullWidth = false }: LayoutProps) {
    // 1. Mounted state Hydration mismatches ko rokne ke liye
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    return (
        <div className="flex min-h-screen bg-background relative selection:bg-primary/20">
            {/* 2. Background ko tabhi render karein jab client load ho jaye */}
            {mounted && <AnimatedBackground />}
            
            <Sidebar />

            <main
                className={cn(
                    "flex-1 min-w-0 relative z-10 transition-all duration-300 ease-in-out flex flex-col",
                    "pt-16", // Mobile
                    "md:pt-0", // Desktop
                    className
                )}
            >
                <div className={cn(
                    "h-full w-full",
                    fullWidth ? "" : "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-8"
                )}>
                    {/* 3. Content rendering logic */}
                    {children}
                </div>
            </main>
        </div>
    );
}