"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Users, Plus, Search, Trash2, Edit, Mail, Phone, Building2, MoreVertical, Save, UserPlus } from "lucide-react";
import { Layout } from "../components/iris/Layout";
import { GlassCard } from "../components/iris/GlassCard";
import { GlowBorderCard } from "../components/iris/GlowBorderCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import api from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { pageLoadAnimations } from "../animations";
import { PipedriveGuard } from "../contexts/PipedriveGuard";
import { Toaster } from "sonner";

interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  role: string;
  createdAt: string;
  avatar?: string;
}

export default function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(true);
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    role: ""
  });

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.replace("/login");
        return;
      }
      if (user.pipedrive_connected === false) {
        console.log("Pipedrive not connected, redirecting to connect page...");
        router.replace("/connect-pipedrive");
      }
    }
  }, [user, authLoading, router]);

  // Flatten Pipedrive data
  const mapPipedriveContact = (c: any): Contact => ({
    id: c.id,
    name: c.name || `${c.first_name || ""} ${c.last_name || ""}`.trim(),
    email: c.primary_email || (c.email?.[0]?.value ?? ""),
    phone: c.phone?.[0]?.value ?? "",
    company: c.org_name || "",
    role: c.job_title || "",
    createdAt: new Date(c.add_time || Date.now()).toLocaleDateString(),
  });

  // Fetch contacts from API
  const fetchContacts = useCallback(async () => {
    try {
      setLoading(true);
      const connectedUserId = localStorage.getItem("pipedrive_connected_userId");
      if (!connectedUserId) return;

      const res = await api.get(`/pipedrive/contacts?userId=${connectedUserId}`);
      console.log(res)
      const data = Array.isArray(res?.data?.data) ? res.data.data : [];
      setContacts(data.map(mapPipedriveContact));
    } catch (err) {
      console.error("Error fetching contacts:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Auth + Pipedrive connection check
  useEffect(() => {
    if (!authLoading) {
      const connectedUserId = localStorage.getItem("pipedrive_connected_userId");
      if (!user && !connectedUserId) {
        router.push("/connect-pipedrive");
      } else {
        fetchContacts();
      }
    }
  }, [user, authLoading, router, fetchContacts]);

  // Pipedrive login
  const loginWithPipedrive = async () => {
    try {
      const res = await api.get("/me");
      const userId = res.data?.data.id;
      if (!userId) return;

      localStorage.setItem("pipedrive_connected_userId", userId);
      localStorage.setItem("pipedrive_connected_at", new Date().toISOString());

      window.location.href = `/api/pipedrive/oauth?state=${encodeURIComponent(userId)}`;
    } catch (err) {
      console.error("Error logging in with Pipedrive:", err);
    }
  };

  // Create, Update, Delete
  const handleCreate = async () => {
    if (!formData.name.trim() || !formData.email.trim()) return;
    try {
      const connectedUserId = localStorage.getItem("pipedrive_connected_userId");
      if (!connectedUserId) return;

      await api.post("/pipedrive/contacts", { ...formData });
      fetchContacts();
      setIsCreateOpen(false);
      resetForm();
    } catch (err) {
      console.error("Error creating contact:", err);
    }
  };

  const handleUpdate = async () => {
    if (!selectedContact) return;
    try {
      const connectedUserId = localStorage.getItem("pipedrive_connected_userId");
      if (!connectedUserId) return;

      await api.put("/pipedrive/contacts", { userId: connectedUserId, id: selectedContact.id, ...formData });
      fetchContacts();
      setIsEditOpen(false);
      resetForm();
    } catch (err) {
      console.error("Error updating contact:", err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const connectedUserId = localStorage.getItem("pipedrive_connected_userId");
      if (!connectedUserId) return;

      await api.delete(`/pipedrive/contacts?id=${id}&userId=${connectedUserId}`);
      fetchContacts();
    } catch (err) {
      console.error("Error deleting contact:", err);
    }
  };

  const openEdit = (contact: Contact) => {
    setSelectedContact(contact);
    setFormData({
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      company: contact.company,
      role: contact.role,
    });
    setIsEditOpen(true);
  };

  const resetForm = () => {
    setFormData({ name: "", email: "", phone: "", company: "", role: "" });
    setSelectedContact(null);
  };

  const getInitials = (name: string) => name.split(" ").map(n => n[0]).join("").toUpperCase();

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent"></div>
        </div>
      </Layout>
    );
  }

  return (
    <PipedriveGuard>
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
        {/* Header */}
        <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8 ${pageLoadAnimations.header}`}>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-3">
              <Users className="w-6 h-6 sm:w-8 sm:h-8 text-iris-pink" />
              Contacts
            </h1>
            <p className="text-muted-foreground">Create, update, and manage your contacts</p>
          </div>
          <Button className="iris-glow gap-2" onClick={() => { resetForm(); setIsCreateOpen(true); }}>
            <UserPlus className="w-4 h-4" />
            New Contact
          </Button>
        </div>

        {/* Search */}
        <div className={`relative max-w-md mb-4 sm:mb-6 ${pageLoadAnimations.headerWithDelay(4)}`}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search contacts..."
            className="pl-10 bg-secondary/50 border-border/50"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Contacts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contacts.filter(contact =>
            contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            contact.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            contact.company.toLowerCase().includes(searchQuery.toLowerCase())
          ).map((contact, i) => {
            const { className, style } = pageLoadAnimations.gridItem(i);
            return (
              <GlowBorderCard key={contact.id} className={className} style={style}>
                <GlassCard className="h-full group" hover={false}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-iris-pink to-accent flex items-center justify-center text-white font-bold">
                        {getInitials(contact.name)}
                      </div>
                      <div>
                        <h3 className="font-semibold">{contact.name}</h3>
                        <p className="text-sm text-muted-foreground">{contact.role}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                      <span>{contact.company}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span className="truncate">{contact.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      <span>{contact.phone}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-border/50">
                    <span className="text-xs text-muted-foreground">Added {contact.createdAt}</span>
                    <div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" className="text-foreground hover:text-foreground hover:bg-secondary" onClick={() => openEdit(contact)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" className="!text-red-500 hover:!text-red-500 hover:bg-red-500/10" onClick={() => handleDelete(contact.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </GlassCard>
              </GlowBorderCard>
            );
          })}
        </div>

        {contacts.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No contacts found</p>
          </div>
        )}

        {/* Create Dialog */}
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-iris-pink" />
                Create New Contact
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input placeholder="Full Name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="bg-secondary/50" />
              <Input placeholder="Email" type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="bg-secondary/50" />
              <Input placeholder="Phone" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="bg-secondary/50" />
              <Input placeholder="Company" value={formData.company} onChange={e => setFormData({ ...formData, company: e.target.value })} className="bg-secondary/50" />
              <Input placeholder="Role" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} className="bg-secondary/50" />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} className="bg-iris-pink hover:bg-iris-pink/90">Create Contact</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-iris-pink" />
                Edit Contact
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input placeholder="Full Name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="bg-secondary/50" />
              <Input placeholder="Email" type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="bg-secondary/50" />
              <Input placeholder="Phone" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="bg-secondary/50" />
              <Input placeholder="Company" value={formData.company} onChange={e => setFormData({ ...formData, company: e.target.value })} className="bg-secondary/50" />
              <Input placeholder="Role" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} className="bg-secondary/50" />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
              <Button onClick={handleUpdate} className="bg-iris-pink hover:bg-iris-pink/90 gap-2">
                <Save className="w-4 h-4" />
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Layout>
    </PipedriveGuard>
  );
}
