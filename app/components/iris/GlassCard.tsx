"use client"
import { cn } from "../../lib/utils";
import { ReactNode, CSSProperties } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  glowColor?: "primary" | "accent" | "none";
  hover?: boolean;
  style?: CSSProperties;
  onClick?: () => void;
}

export function GlassCard({
  children,
  className,
  glowColor = "none",
  hover = true,
  style,
  onClick
}: GlassCardProps) {
  return (
    <div
      className={cn(
        "glass-panel rounded-xl p-4 sm:p-6 transition-all duration-300 w-full",
        hover && "hover:border-primary/30 hover:bg-secondary/50",
        glowColor === "primary" && "iris-glow-sm",
        glowColor === "accent" && "iris-purple-glow",
        onClick && "cursor-pointer",
        className
      )}
      style={style}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
