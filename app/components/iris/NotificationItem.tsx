import { cn } from "../../lib/utils";
import { LucideIcon } from "lucide-react";

interface NotificationItemProps {
  icon: LucideIcon;
  title: string;
  description: string;
  time: string;
  type: "info" | "success" | "warning" | "deal";
  read?: boolean;
}

const typeStyles = {
  info: "bg-primary/10 text-primary border-primary/30",
  success: "bg-iris-success/10 text-iris-success border-iris-success/30",
  warning: "bg-iris-warning/10 text-iris-warning border-iris-warning/30",
  deal: "bg-accent/10 text-accent border-accent/30",
};

export function NotificationItem({
  icon: Icon,
  title,
  description,
  time,
  type,
  read = false,
}: NotificationItemProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-4 p-4 rounded-lg transition-all duration-200",
        "hover:bg-secondary/50 cursor-pointer border border-transparent",
        !read && "bg-secondary/30 border-border/50"
      )}
    >
      <div
        className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center border",
          typeStyles[type]
        )}
      >
        <Icon className="w-5 h-5" />
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h4 className={cn("font-medium text-sm", !read && "text-foreground")}>
            {title}
          </h4>
          {!read && <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1" />}
        </div>
        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{description}</p>
        <span className="text-xs text-muted-foreground mt-2 block">{time}</span>
      </div>
    </div>
  );
}
