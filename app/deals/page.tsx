"use client";

import { Layout } from "../components/iris/Layout";
import { pageLoadAnimations } from "../animations";
import { IrisCard } from "../components/iris/IrisCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import api from "../lib/api";
import { useEffect, useState, useCallback, useRef } from "react"; // Added useRef
import { useAuth } from "../contexts/AuthContext";
import { PipedriveGuard } from "../contexts/PipedriveGuard";
import { useRouter } from "next/navigation";
import {
  TrendingUp,
  Plus,
  Search,
  Trash2,
  Edit,
  DollarSign,
  Building2,
  User,
  Save
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { toast, Toaster } from "sonner";

interface Deal {
  id: string;
  title: string;
  company: string;
  value: number;
  stage: string;
  owner: string;
  probability: number;
  createdAt: string;
  status: string;
}

const stages = ["Lead", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];

export default function Deals() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // 🛡️ Prevent double calls or calls before auth is ready
  const isInitialMount = useRef(true);

  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    value: ""
  });

  // 2. Safe Fetch Function
  const fetchDeals = useCallback(async () => {
    if (authLoading || !user) return;

    try {
      setLoading(true);
      const connectedUserId = localStorage.getItem("pipedrive_connected_userId") || user.id;

      const res = await api.get(`/pipedrive/deals?userId=${connectedUserId}`);
      const data = Array.isArray(res?.data?.data) ? res.data.data : [];

      const mappedDeals: Deal[] = data.map((deal: any) => ({
        id: deal._id || deal.id,
        title: deal.title || "Untitled Deal",
        company: deal.company || "No Company",
        value: Number(deal.value || 0),
        stage: deal.stage || "Lead",
        owner: deal.owner_name || "Unknown",
        status: deal.status || "open",
        probability: deal.probability || 0,
        createdAt: deal.createdAt ? new Date(deal.createdAt).toLocaleDateString() : "",
      }));

      setDeals(mappedDeals);
    } catch (err: any) {
      console.error("Error fetching deals:", err);
      // Logic: Interceptor handles 401. We only toast other errors.
      if (err.response?.status !== 401) {
        toast.error("Failed to load deals");
      }
    } finally {
      setLoading(false);
    }
  }, [user, authLoading]);

  useEffect(() => {
    if (!authLoading && user?.pipedrive_connected) {
      fetchDeals();
    }
  }, [authLoading, user, fetchDeals]);

  const resetForm = () => {
    setFormData({ title: "", value: "" });
    setSelectedDeal(null);
  };

  const handleCreate = async () => {
    if (!formData.title.trim()) return;
    try {
      await api.post("/pipedrive/deals", {
        ...formData,
        value: Number(formData.value),
        probability: 20
      });
      toast.success("Deal created!");
      fetchDeals();
      setIsCreateOpen(false);
      resetForm();
    } catch (err) {
      toast.error("Failed to create deal");
    }
  };

  const handleUpdate = async () => {
    if (!selectedDeal) return;
    try {
      await api.put(`/pipedrive/deals/`, {
        id: selectedDeal.id,
        ...formData,
        value: Number(formData.value)
      });
      toast.success("Deal updated");
      fetchDeals();
      setIsEditOpen(false);
      resetForm();
    } catch (err) {
      toast.error("Failed to update deal");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    try {
      await api.delete(`/pipedrive/deals/${id}`);
      toast.success("Deal deleted");
      fetchDeals();
    } catch (err) {
      toast.error("Delete failed");
    }
  };

  const handleStageChange = async (dealId: string, newStage: string) => {
    try {
      await api.put(`/pipedrive/deals`, { id: dealId, stage: newStage });
      fetchDeals();
    } catch (err) {
      toast.error("Stage update failed");
    }
  };

  const openEdit = (deal: Deal) => {
    setSelectedDeal(deal);
    setFormData({ title: deal.title, value: deal.value.toString() });
    setIsEditOpen(true);
  };

  const filteredDeals = deals.filter(deal => {
    const matchesSearch = deal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.company.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStage = stageFilter === "all" || deal.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  const totalValue = filteredDeals.reduce((sum, deal) => sum + deal.value, 0);
  const weightedValue = filteredDeals.reduce((sum, deal) => sum + (deal.value * (deal.probability || 0) / 100), 0);

  const getStageColor = (stage: string) => {
    switch (stage) {
      case "Won": return "bg-iris-success/20 text-foreground";
      case "Lost": return "bg-iris-error/20 text-foreground";
      case "Negotiation": return "bg-iris-warning/20 text-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  // 4. Loading State Guard (Prevents flickers and early API calls)
  if (authLoading) {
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
        {/* UI Content - No Changes to your styles */}
        <div className={`mb-6 sm:mb-8 ${pageLoadAnimations.header}`}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2 sm:gap-3">
                <TrendingUp className="w-6 h-6 sm:w-8 sm:h-8 text-accent" />
                Deals
              </h1>
              <p className="text-muted-foreground text-sm sm:text-base">Manage your deals pipeline</p>
            </div>
            <Button className="iris-glow gap-2 w-full sm:w-auto" onClick={() => { resetForm(); setIsCreateOpen(true); }}>
              <Plus className="w-4 h-4" />
              New Deal
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 mb-6">
          <IrisCard delay={1} hover={false} contentClassName="h-full">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center border border-accent/30">
                <TrendingUp className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold font-display">{filteredDeals.length}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Total Deals</p>
              </div>
            </div>
          </IrisCard>

          <IrisCard delay={2} hover={false} contentClassName="h-full">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-iris-success/10 flex items-center justify-center border border-iris-success/30">
                <DollarSign className="w-5 h-5 text-iris-success" />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold font-display">${totalValue.toLocaleString()}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Total Value</p>
              </div>
            </div>
          </IrisCard>

          <IrisCard delay={3} hover={false} contentClassName="h-full">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/30">
                <DollarSign className="w-5 h-5 text-foreground" />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold font-display">${weightedValue.toLocaleString()}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Weighted Value</p>
              </div>
            </div>
          </IrisCard>
        </div>

        <div className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6 ${pageLoadAnimations.cardWithDelay(4)}`}>
          <div className="relative flex-1 sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search deals..."
              className="pl-10 bg-secondary/50 border-border/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={stageFilter} onValueChange={setStageFilter}>
            <SelectTrigger className="w-full sm:w-[180px] bg-secondary/50">
              <SelectValue placeholder="Filter by stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stages</SelectItem>
              {stages.map(stage => (
                <SelectItem key={stage} value={stage}>{stage}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <IrisCard delay={5} hover={false} fullHeight={false}>
          <div className="space-y-2 sm:space-y-3">
            {loading ? (
              <div className="text-center py-12">
                <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                <p className="text-sm text-muted-foreground">Fetching pipeline...</p>
              </div>
            ) : filteredDeals.length === 0 ? (
              <div className="text-center py-12">
                <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No deals found</p>
              </div>
            ) : (
              filteredDeals.map((deal) => (
                <div key={deal.id} className="p-3 sm:p-4 rounded-lg bg-secondary/30 border border-border/50 hover:border-accent/30 transition-all group/deal flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center border border-accent/30">
                      <Building2 className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm sm:text-base">{deal.title}</h3>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <User className="w-3 h-3" />
                        <span>{deal.owner}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 sm:gap-6">
                    <div className="text-right hidden sm:block">
                      <p className="text-lg font-bold">${deal.value.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Status: {deal.status}</p>
                    </div>

                    <Select value={deal.stage} onValueChange={(v) => handleStageChange(deal.id, v)}>
                      <SelectTrigger className={`w-[110px] sm:w-[140px] text-xs h-8 sm:h-10 ${getStageColor(deal.stage)}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {stages.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>

                    <div className="flex items-center gap-1 opacity-0 group-hover/deal:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(deal)}><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-500/10" onClick={() => handleDelete(deal.id)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </IrisCard>

        {/* Dialogs - Kept identical to your original UI */}
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-accent" />
                Create New Deal
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Deal Title</label>
                <Input placeholder="e.g. Enterprise Solution" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Value ($)</label>
                <Input type="number" placeholder="0.00" value={formData.value} onChange={e => setFormData({ ...formData, value: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} className="iris-glow">Create Deal</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-accent" />
                Edit Deal
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Deal Title</label>
                <Input value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Value ($)</label>
                <Input type="number" value={formData.value} onChange={e => setFormData({ ...formData, value: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
              <Button onClick={handleUpdate} className="iris-glow gap-2">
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