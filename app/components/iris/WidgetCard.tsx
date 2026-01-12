import { cn } from "../../lib/utils";
import { LucideIcon, ChevronRight } from "lucide-react";
import { GlassCard } from "./GlassCard";
import { GlowBorderCard } from "./GlowBorderCard";
import { CSSProperties } from "react";
import Link from "next/link";

interface WidgetCardProps {
  title: string;
  icon: LucideIcon;
  children: React.ReactNode;
  className?: string;
  iconColor?: string;
  action?: React.ReactNode;
  style?: CSSProperties;
  viewAllLink?: string;
}

export function WidgetCard({
  title,
  icon: Icon,
  children,
  className,
  iconColor = "text-primary",
  action,
  style,
  viewAllLink
}: WidgetCardProps) {
  return (
    <GlowBorderCard className={className}>
      <GlassCard className="flex flex-col h-full" style={style} hover={false}>
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className={cn(
              "w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0",
              "border border-border/50"
            )}>
              <Icon className={cn("w-4 h-4 sm:w-5 sm:h-5", iconColor)} />
            </div>
            <h3 className="font-display text-xs sm:text-sm font-semibold uppercase tracking-wider truncate">
              {title}
            </h3>
          </div>
          {action && <div className="flex-shrink-0">{action}</div>}
        </div>
        <div className="flex-1 overflow-hidden">
          {children}
        </div>
        {viewAllLink && (
          <Link
            href={viewAllLink}
            className="mt-3 sm:mt-4 pt-2 sm:pt-3 border-t border-border/50 flex items-center justify-center gap-1 text-xs sm:text-sm text-primary hover:text-primary/80 transition-colors group"
          >
            View All
            <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        )}
      </GlassCard>
    </GlowBorderCard>
  );
}
