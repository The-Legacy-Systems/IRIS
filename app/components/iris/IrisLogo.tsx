import { cn } from "../../lib/utils";

interface IrisLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  animated?: boolean;
}

const sizeClasses = {
  sm: "w-8 h-8",
  md: "w-12 h-12",
  lg: "w-20 h-20",
  xl: "w-32 h-32",
};

export function IrisLogo({ className, size = "md", animated = true }: IrisLogoProps) {
  return (
    <div className={cn("relative", sizeClasses[size], className)}>
      {/* Outer ring */}
      <div 
        className={cn(
          "absolute inset-0 rounded-full border-2 border-primary/30",
          animated && "animate-spin-slow"
        )}
      />
      
      {/* Middle ring */}
      <div 
        className={cn(
          "absolute inset-2 rounded-full border border-primary/50",
          animated && "animate-spin-slow"
        )}
        style={{ animationDirection: "reverse", animationDuration: "6s" }}
      />
      
      {/* Inner glow */}
      <div className="absolute inset-3 rounded-full bg-gradient-to-br from-primary via-accent to-primary opacity-80" />
      
      {/* Core */}
      <div className={cn(
        "absolute inset-4 rounded-full bg-background flex items-center justify-center",
        animated && "animate-pulse-glow"
      )}>
        <div className="w-2 h-2 rounded-full bg-primary" />
      </div>
      
      {/* Glow effect */}
      <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl -z-10" />
    </div>
  );
}
