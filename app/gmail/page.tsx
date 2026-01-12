"use client"

import { Layout } from "../components/iris/Layout";
import { IrisCard } from "../components/iris/IrisCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { useEffect } from "react";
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
  Paperclip
} from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { toast } from "sonner";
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

  useEffect(() => {
    const fetchEmails = async () => {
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
      }
    };
    fetchEmails();
  }, []);

  const filteredEmails = emails.filter(email =>
    email.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
    email.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEmailClick = async (email: Email) => {
    // 1️⃣ Instantly show selected email (fast UI)
    setSelectedEmail(email);
    setLoadingEmail(true);

    // 2️⃣ Optimistic unread update
    if (email.unread) {
      setEmails(prev =>
        prev.map(e =>
          e.id === email.id ? { ...e, unread: false } : e
        )
      );
    }

    try {
      // 3️⃣ Fetch FULL email details (body etc.)
      const id= email.id;
      const detailRes = await fetch(`/api/google/gmail/${id}`);
      if (!detailRes.ok) {
        throw new Error("Failed to load email details");
      }

      const fullEmail: Email = await detailRes.json();

      // 4️⃣ Update right panel with full body
      setSelectedEmail(fullEmail);

      // 5️⃣ Sync unread to backend
      if (email.unread) {
        await fetch(`/api/emails/${email.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ unread: false }),
        });
      }

    } catch (err) {
      console.error("Email open failed", err);

      // 6️⃣ Rollback unread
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

  const fetchEmails = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/emails');
      const data = await response.json();
      setEmails(data);
    } catch (error) {
      toast.error("Failed to sync inbox");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmails();
  }, []);

  // 1. Sending Email to Server
  const handleSendEmail = async () => {
    if (!composeData.to || !composeData.subject) return;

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
        const sentEmail = await res.json(); // Backend se sent email object lein
        setEmails([sentEmail, ...emails]); // Foran list mein add karein
        setIsComposeOpen(false);
        setComposeData({ to: "", subject: "", body: "" });
        toast.success("Message sent");
      }
    } catch (error) {
      toast.error("Network error");
    }
  };
  // 2. Real Deleting from Database
  const handleDelete = async (id?: string) => {
    if (!id) return; // Guard clause

    try {
      const response = await fetch(`/api/emails/${id}`, { method: 'DELETE' });
      if (response.ok) {
        setEmails(prev => prev.filter(e => e.id !== id));
        setSelectedEmail(null);
        toast.success("Email deleted forever");
      }
    } catch (err) {
      toast.error("Database sync failed");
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



  const unreadCount = emails.filter(e => e.unread).length;

  return (
    <Layout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8 animate-fade-in">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-3">
            <Mail className="w-6 h-6 sm:w-8 sm:h-8 text-accent" />
            Gmail
          </h1>
          <p className="text-muted-foreground">{unreadCount} unread messages</p>
        </div>
        <Button className="iris-glow gap-2 btn-animated" onClick={() => setIsComposeOpen(true)}>
          <Plus className="w-4 h-4" />
          Compose
        </Button>
      </div>

      {/* Search Bar */}
      <div className="mb-4 sm:mb-6 animate-fade-in" style={{ animationDelay: "0.1s" }}>
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search emails..."
            className="pl-10 bg-secondary/50 border-border/50"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Email List */}
        <div className="lg:col-span-1">
          <IrisCard
            title={<h2 className="font-display text-xs sm:text-sm font-semibold uppercase tracking-wider mb-4">Inbox</h2>}
            delay={2}
            className="h-full"
            hover={false}
          >
            <div className="space-y-1">
              {filteredEmails.map((email) => (
                <div
                  key={email.id}
                  className={`p-3 rounded-lg cursor-pointer transition-all duration-200 hover:bg-secondary/50 ${selectedEmail?.id === email.id ? 'bg-secondary/70' : ''
                    } ${email.unread ? 'border-l-2 border-primary' : ''}`}
                  onClick={() => handleEmailClick(email)}
                >
                  <div className="flex items-start justify-between mb-1">
                    <span className={`text-sm truncate flex-1 ${email.unread ? 'font-semibold' : ''}`}>
                      {email.from}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => handleStarToggle(email, e)}
                        className="hover:scale-110 transition-transform"
                      >
                        <Star className={`w-3 h-3 ${email.starred ? 'fill-iris-warning text-iris-warning' : 'text-muted-foreground'}`} />
                      </button>
                      <span className="text-xs text-muted-foreground ml-1">{email.time}</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{email.subject}</p>
                </div>
              ))}
            </div>

            {filteredEmails.length === 0 && (
              <div className="text-center py-8">
                <Mail className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No emails found</p>
              </div>
            )}
          </IrisCard>
        </div>

        {/* Email Content */}
        <div className="lg:col-span-2">
          <IrisCard
            delay={3}
            className="h-full"
            hover={false}
          >
            {selectedEmail ? (
              <div>
                <div className="flex items-start justify-between mb-3 sm:mb-4 pb-4 border-b border-border/50">
                  <div className="flex-1">
                    <h2 className="font-display text-xl font-bold mb-2 wrap-break-word">{selectedEmail.subject}</h2>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">{selectedEmail.from}</span>
                      <span>to</span>
                      <span>{selectedEmail.to}</span>
                      <span className="ml-auto">{selectedEmail.time}</span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedEmail(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <div className="mb-4 sm:mb-6 text-sm leading-relaxed break-words whitespace-pre-wrap overflow-hidden">
                  {selectedEmail.body}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-border/50">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 btn-animated"
                    onClick={() => handleReply(selectedEmail)}
                  >
                    <Reply className="w-4 h-4" />
                    Reply
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 btn-animated"
                  >
                    <Forward className="w-4 h-4" />
                    Forward
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 btn-animated text-iris-warning"
                    onClick={() => handleArchive(selectedEmail)}
                  >
                    <Archive className="w-4 h-4" />
                    Archive
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 btn-animated !text-red-500 hover:!text-red-500"
                    onClick={() => handleDelete(selectedEmail.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-20">
                <Mail className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Select an email to read</p>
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
            <Button variant="outline" className="gap-2">
              <Paperclip className="w-4 h-4" />
              Attach
            </Button>
            <Button variant="outline" onClick={() => setIsComposeOpen(false)}>Cancel</Button>
            <Button onClick={handleSendEmail} className="iris-glow gap-2">
              <Send className="w-4 h-4" />
              Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
