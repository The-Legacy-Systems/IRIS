"use client"

import { Layout } from "../components/iris/Layout";
import { IrisCard } from "../components/iris/IrisCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { useEffect } from "react";
import PageLoader from "../components/PageLoader";
import {
  Mail,
  Star,
  Archive,
  Trash2,
  Reply,
  Forward,
  Search,
  Plus,
  X,
  Send,
  Paperclip,
  Loader2
} from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { toast, Toaster } from "sonner";
import { Textarea } from "../components/ui/textarea";

interface Email {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  time: string;
  unread: boolean;
  starred: boolean;
}

export default function Gmail() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeData, setComposeData] = useState({ to: "", subject: "", body: "" });
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isForwardOpen, setIsForwardOpen] = useState(false);
  const [forwardEmail, setForwardEmail] = useState(""); // Receiver's email

  useEffect(() => {
    const fetchEmails = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/google/gmail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "list",
            payload: {
              maxResults: 25,
              query: "in:inbox",
            },
          }),
        });
        console.log(res)
        const data = await res.json();
        console.log("the data will be ", data)
        setEmails(data.data);
      } catch (error) {
        console.error("Failed to load emails", error);
      } finally {
        setLoading(false);
      }
    };
    fetchEmails();
  }, []);

  const filteredEmails = (emails || []).filter(email => {
    const from = email?.from?.toLowerCase() || "";
    const subject = email?.subject?.toLowerCase() || "";
    const query = searchQuery.toLowerCase();

    return from.includes(query) || subject.includes(query);
  });

  const handleForwardClick = () => {
    if (!selectedEmail) return;

    setComposeData({
      to: "",
      subject: `Fwd: ${selectedEmail.subject}`,
      body: `\n\n---------- Forwarded message ----------\nFrom: ${selectedEmail.from}\nDate: ${selectedEmail.time}\nSubject: ${selectedEmail.subject}\n\n${selectedEmail.body}`
    });
    setIsForwardOpen(true);
  };

  const handleEmailClick = async (email: Email) => {
    setSelectedEmail(email);
    setLoadingEmail(true);

    if (email.unread) {
      setEmails(prev =>
        prev.map(e =>
          e.id === email.id ? { ...e, unread: false } : e
        )
      );
    }

    try {
      const id = email.id;
      const detailRes = await fetch(`/api/google/gmail/${id}`);
      if (!detailRes.ok) {
        throw new Error("Failed to load email details");
      }

      const fullEmail: Email = await detailRes.json();

      setSelectedEmail(fullEmail);

      if (email.unread) {
        await fetch(`/api/emails/${email.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ unread: false }),
        });
      }

    } catch (err) {
      console.error("Email open failed", err);


      if (email.unread) {
        setEmails(prev =>
          prev.map(e =>
            e.id === email.id ? { ...e, unread: true } : e
          )
        );
      }

      toast.error("Failed to load email");
    } finally {
      setLoadingEmail(false);
    }
  };



  const handleStarToggle = (email: Email, e: React.MouseEvent) => {
    e.stopPropagation();
    setEmails(emails.map(e =>
      e.id === email.id ? { ...e, starred: !e.starred } : e
    ));
    toast.success(email.starred ? "Removed from starred" : "Added to starred");
  };

  const handleArchive = (email: Email) => {
    setEmails(emails.filter(e => e.id !== email.id));
    setSelectedEmail(null);
    toast.success("Email archived");
  };

  const [isLoading, setIsLoading] = useState(true);


  // 1. Sending Email to Server
  const handleSendEmail = async () => {
    if (!composeData.to || !composeData.subject) return;

    setIsSending(true);
    try {
      const res = await fetch("/api/google/gmail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          payload: composeData,
        }),
      });
      if (res.ok) {
        const sentEmail = await res.json();
        // setEmails([sentEmail, ...emails]);

        setIsComposeOpen(false);
        setIsForwardOpen(false);
        setComposeData({ to: "", subject: "", body: "" });
        toast.success("Message sent");
      }
    } catch (error) {
      toast.error("Network error");
    } finally {
      setIsSending(false);
    }
  };
  // 2. Real Deleting from Database
  const handleDelete = async (id?: string) => {
    if (!id) return; // Guard clause

    setDeletingId(id);
    try {
      const response = await fetch(`/api/emails/${id}`, { method: 'DELETE' });
      if (response.ok) {
        setEmails(prev => prev.filter(e => e.id !== id));
        setSelectedEmail(null);
        toast.success("Email deleted forever");
      }
    } catch (err) {
      toast.error("Database sync failed");
    } finally {
      setDeletingId(null);
    }
  };

  const handleReply = (email: Email) => {
    setComposeData({
      to: email.from,
      subject: `Re: ${email.subject}`,
      body: ""
    });
    setIsComposeOpen(true);
    setSelectedEmail(null);
  };



  const unreadCount = (emails || []).filter(e => e?.unread).length;

  return (
    <Layout>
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
      <PageLoader isVisible={loading} />
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8 animate-fade-in">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-3">
            <Mail className="w-6 h-6 sm:w-8 sm:h-8 text-accent" />
            Gmail
          </h1>
          <p className="text-muted-foreground">{unreadCount} unread messages</p>
        </div>
        <Button className="iris-glow gap-2 btn-animated hover:cursor-pointer" onClick={() => setIsComposeOpen(true)}>
          <Plus className="w-4 h-4" />
          Compose
        </Button>
      </div>

      {/* Search Bar */}
      <div className="mb-4 sm:mb-6 animate-fade-in" style={{ animationDelay: "0.1s" }}>
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            id="gmail-search-query-field" // Unique ID
            name="q"                      // Google standard search name
            type="search"                 // Browser ko batayein ke ye search field hai
            autoComplete="off"            // Auto-fill rokne ke liye
            placeholder="Search emails..."
            className="pl-10 bg-secondary/50 border-border/50"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-250px)] min-h-[600px]">
        {/* Email List */}
        <div className="lg:col-span-1 h-full flex-1">
          <IrisCard
            title={
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-xs sm:text-sm font-semibold uppercase tracking-widest text-accent">
                  Incoming Transmissions
                </h2>
                <span className="text-[10px] bg-accent/10 text-accent px-2 py-0.5 rounded-full border border-accent/20">
                  {filteredEmails.length}
                </span>
              </div>
            }
            delay={2}
            className="h-full flex flex-col border-accent/10"
            hover={false}
          >
            {/* Scrollable Container */}
            <div
              className="space-y-3 overflow-y-auto pr-2 custom-scrollbar iris-scrollbar"
              style={{ height: 'calc(100vh - 360px)', minHeight: '450px' }}
            >
              {filteredEmails.length > 0 ? (
                filteredEmails.map((email) => (
                  <div
                    key={email.id}
                    className={`group relative p-4 rounded-xl cursor-pointer transition-all duration-300 border
              ${selectedEmail?.id === email.id
                        ? 'bg-accent/10 border-accent/40 shadow-[0_0_15px_rgba(168,85,247,0.1)]'
                        : 'bg-secondary/20 border-border/40 hover:border-accent/30 hover:bg-secondary/40'
                      } overflow-hidden`}
                    onClick={() => handleEmailClick(email)}
                  >
                    {/* Active Neon Indicator */}
                    {selectedEmail?.id === email.id && (
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent shadow-[0_0_10px_#a855f7]" />
                    )}

                    {/* Top Row: Sender & Time */}
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {/* Avatar with Glow */}
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold border transition-all
                        ${email.unread
                            ? 'bg-accent/20 border-accent text-accent shadow-[0_0_10px_rgba(168,85,247,0.3)]'
                            : 'bg-muted/50 border-border text-muted-foreground'}`}>
                          {email.from ? email.from[0].toUpperCase() : "U"}
                        </div>
                        <div className="flex flex-col">
                          <span className={`text-xs truncate max-w-[100px] transition-colors ${email.unread ? 'font-bold text-foreground' : 'text-muted-foreground'}`}>
                            {email.from?.split('<')[0]?.trim() || "Unknown Sender"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[9px] font-mono text-muted-foreground/60">
                          {email.time}
                        </span>
                        <button
                          onClick={(e) => handleStarToggle(email, e)}
                          className="hover:scale-125 transition-transform hover:cursor-pointer"
                        >
                          <Star className={`w-3 h-3 ${email.starred ? 'fill-iris-warning text-iris-warning' : 'text-muted-foreground/30'}`} />
                        </button>
                      </div>
                    </div>

                    {/* Subject & Preview */}
                    <div className="pl-10">
                      <h4 className={`text-sm mb-1 truncate tracking-tight ${email.unread ? 'text-accent font-semibold' : 'text-foreground/90'}`}>
                        {email.subject || "(No Subject)"}
                      </h4>
                      <p className="text-xs text-muted-foreground/60 line-clamp-1 italic font-light">
                        {email.body ? email.body.substring(0, 50).replace(/<[^>]*>?/gm, '') : "No preview available..."}
                      </p>
                    </div>

                    {/* Glass Hover Overlay */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-gradient-to-r from-accent/5 via-transparent to-transparent pointer-events-none transition-opacity duration-500" />
                  </div>
                ))
              ) : (
                /* Empty State */
                <div className="flex flex-col items-center justify-center py-20 opacity-40">
                  <div className="relative mb-4">
                    <Mail className="w-12 h-12 text-muted-foreground" />
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-accent rounded-full animate-ping" />
                  </div>
                  <p className="font-display text-xs tracking-widest uppercase">No Data Found</p>
                </div>
              )}
            </div>
          </IrisCard>
        </div>

        {/* Email Content */}
        <div className="lg:col-span-2 h-full flex-1">
          <IrisCard
            delay={3}
            className="h-[calc(100vh-220px)] flex flex-col overflow-hidden border-accent/10 relative p-1 rounded-lg"
            hover={false}
          >
            {loadingEmail && (
              <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-background/80 backdrop-blur-md transition-all duration-500">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full border-2 border-accent/20 border-t-accent animate-spin" />
                  <div className="absolute inset-0 w-16 h-16 rounded-full bg-accent/20 blur-xl animate-pulse" />
                </div>
                <p className="mt-6 text-xs font-display text-accent tracking-[0.3em] animate-pulse">
                  DECRYPTING TRANSMISSION...
                </p>
              </div>
            )}

            {selectedEmail ? (
              <div className="flex flex-col h-full animate-fade-in">
                {/* 1. FIXED HEADER - Subject and Info */}
                <div className="shrink-0 pb-6 border-b border-border/40">
                  <div className="flex items-start justify-between mb-4">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-gradient leading-tight pr-6">
                      {selectedEmail.subject || "(No Subject)"}
                    </h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="hover:bg-accent/10 hover:text-accent shrink-0 rounded-full hover:cursor-pointer"
                      onClick={() => setSelectedEmail(null)}
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center font-bold text-accent">
                      {selectedEmail.from ? selectedEmail.from[0].toUpperCase() : "U"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground truncate">
                          {selectedEmail.from}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {selectedEmail.time}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        to: <span className="text-accent/80">{selectedEmail.to}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. SCROLLABLE BODY - Custom Scrollbar here */}
                <div className="flex-1 overflow-y-auto my-6 pr-4 custom-scrollbar iris-scrollbar">
                  <div className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-light text-foreground/90 selection:bg-accent/30">
                    {selectedEmail.body}
                  </div>
                </div>

                {/* 3. FIXED FOOTER - Action Buttons */}
                <div className="shrink-0 pt-6 border-t border-border/40 flex flex-wrap items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 border-accent/20 hover:border-accent/50 hover:bg-accent/5 transition-all  hover:cursor-pointer"
                    onClick={() => handleReply(selectedEmail)}
                  >
                    <Reply className="w-4 h-4 text-accent" />
                    Reply
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 border-border/50 hover:border-accent/30 hover:cursor-pointer"
                    onClick={handleForwardClick}
                  >
                    <Forward className="w-4 h-4" />
                    Forward
                  </Button>

                  <div className="flex-1" />

                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 border-border/50 hover:bg-iris-warning/10 hover:text-iris-warning transition-colors hover:cursor-pointer"
                    onClick={() => handleArchive(selectedEmail)}
                  >
                    <Archive className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ) : (
              /* Empty State - Selection Prompt */
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="relative mb-6">
                  <div className="absolute inset-0 bg-accent/20 blur-3xl rounded-full animate-pulse" />
                  <Mail className="w-20 h-20 text-muted-foreground/20 relative z-10" />
                </div>
                <h3 className="font-display text-sm tracking-[0.3em] uppercase text-muted-foreground/40">
                  Waiting for Transmission
                </h3>
                <p className="text-[10px] text-muted-foreground/30 mt-2 font-mono">
                  Select an entry from the list to begin decryption
                </p>
              </div>
            )}
          </IrisCard>
        </div>
      </div>

      {/* Compose Email Dialog */}
      <Dialog open={isComposeOpen} onOpenChange={setIsComposeOpen}>
        <DialogContent className="bg-card border-border max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-accent" />
              New Message
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">To</label>
              <Input
                placeholder="recipient@example.com"
                value={composeData.to}
                onChange={(e) => setComposeData({ ...composeData, to: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Subject</label>
              <Input
                placeholder="Email subject..."
                value={composeData.subject}
                onChange={(e) => setComposeData({ ...composeData, subject: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Message</label>
              <Textarea
                placeholder="Write your message..."
                value={composeData.body}
                onChange={(e) => setComposeData({ ...composeData, body: e.target.value })}
                className="bg-secondary/50 min-h-[200px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="gap-2 hover:cursor-pointer">
              <Paperclip className="w-4 h-4" />
              Attach
            </Button>
            <Button className=" hover:cursor-pointer" variant="outline" onClick={() => setIsComposeOpen(false)}>Cancel</Button>
            <Button onClick={handleSendEmail} className="iris-glow gap-2 hover:cursor-pointer">
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Forward Email Dialog */}
      <Dialog open={isForwardOpen} onOpenChange={setIsForwardOpen}>
        <DialogContent className="bg-card border-border max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-accent">
              <Forward className="w-5 h-5" />
              Forward Transmission
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium mb-2 block text-muted-foreground uppercase tracking-wider">Forward To</label>
              <Input
                name="forward-recipient" // Unique name
                placeholder="recipient@example.com"
                value={composeData.to}
                onChange={(e) => setComposeData({ ...composeData, to: e.target.value })}
                className="bg-secondary/50 border-accent/20 focus:border-accent"
              />
            </div>
            <div className="opacity-70">
              <label className="text-xs font-medium mb-2 block text-muted-foreground">Subject</label>
              <Input
                disabled
                value={composeData.subject}
                className="bg-secondary/30 border-none cursor-not-allowed"
              />
            </div>
            <div>
              <label className="text-xs font-medium mb-2 block text-muted-foreground">Message Content</label>
              <Textarea
                value={composeData.body}
                onChange={(e) => setComposeData({ ...composeData, body: e.target.value })}
                className="bg-secondary/50 min-h-[150px] text-xs font-mono"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsForwardOpen(false)} className="hover:cursor-pointer">
              Cancel
            </Button>
            <Button
              onClick={handleSendEmail}
              disabled={isSending || !composeData.to}
              className="iris-glow gap-2 hover:cursor-pointer"
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Forward Message
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
