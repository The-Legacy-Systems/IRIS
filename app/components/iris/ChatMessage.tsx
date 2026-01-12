import { cn } from "../../lib/utils";
import { Avatar, AvatarFallback } from "../../components/ui/avatar";
import { User } from "lucide-react";
import { IrisLogo } from "./IrisLogo";
import ReactMarkdown from "react-markdown"; 

interface ChatMessageProps {
  content: string;
  isUser: boolean;
  timestamp: string;
}

export function ChatMessage({ content, isUser, timestamp }: ChatMessageProps) {
  return (
    <div
      className={cn(
        "flex gap-3 animate-fade-in",
        isUser && "flex-row-reverse"
      )}
    >
      {isUser ? (
        <Avatar className="w-10 h-10 border border-border">
          <AvatarFallback className="bg-secondary">
            <User className="w-5 h-5 text-muted-foreground" />
          </AvatarFallback>
        </Avatar>
      ) : (
        <div className="w-10 h-10 flex items-center justify-center">
          <IrisLogo size="sm" animated={false} />
        </div>
      )}
      
   
      <div className={cn("flex-1 min-w-0 max-w-[80%]", isUser && "flex flex-col items-end")}>
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm",
            isUser
              ? "bg-primary text-primary-foreground rounded-br-sm"
              : "glass-panel rounded-bl-sm text-foreground"
          )}
        >
          {/* Step 2 & 3: Markdown implement aur formatting classes */}
          <div className="prose prose-sm dark:prose-invert max-w-none break-words whitespace-pre-wrap">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        </div>
        <span className="text-xs text-muted-foreground mt-1">{timestamp}</span>
      </div>
    </div>
  );
}