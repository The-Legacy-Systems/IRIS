"use client";

import { Layout } from "../components/iris/Layout";
import { pageLoadAnimations } from "../animations";
import { IrisCard } from "../components/iris/IrisCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import api from "../lib/api";
import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  TrendingUp,
  Plus,
  Search,
  Trash2,
  Edit,
  DollarSign,
  Building2,
  User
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
import { toast } from "sonner";

interface Deal {
  id: string;
  title: string;
  company: string;
  value: number;
  stage: string;
  owner: string;
  probability: number;
  createdAt: string;
  status:string;
}

const stages = ["Lead", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];

export default function Deals() {
  const { user, loading: authLoading } = useAuth();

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

  // Fetch deals
  const fetchDeals = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/pipedrive/deals", { withCredentials: true });
      console.log(res.data.data)
      const data = Array.isArray(res.data.data) ? res.data.data : [];

      const mappedDeals: Deal[] = data.map((deal: any) => ({
        id: deal._id || deal.id,
        title: deal.title || "",
        company: deal.company || "",
        value: Number(deal.value || 0),
        stage: deal.stage || "Lead",
        owner: deal.owner_name || "",
        status: deal.status || "",
        createdAt: deal.createdAt ? new Date(deal.createdAt).toLocaleDateString() : "",
      }));

      setDeals(mappedDeals);
    } catch (err) {
      console.error("Fetch Deals Error:", err);
      toast.error("Failed to fetch deals");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load deals on mount
  useEffect(() => {
    if (!authLoading) fetchDeals();
  }, [authLoading, fetchDeals]);

  const resetForm = () => {
    setFormData({ title:"", value: "" });
    setSelectedDeal(null);
  };

  // Create
  const handleCreate = async () => {
    try {
      const probability = formData.stage === "Lead" ? 15 :
                          formData.stage === "Qualified" ? 30 : 50;
      await api.post("/pipedrive/deals", {
        ...formData,
        value: Number(formData.value),
        probability
      }, { withCredentials: true });

      fetchDeals();
      resetForm();
      setIsCreateOpen(false);
    } catch (err) {
      console.error("Create error:", err);
      toast.error("Failed to create deal");
    }
  };

  // Update
  const handleUpdate = async () => {
    if (!selectedDeal) return;
    try {
      await api.put(`/pipedrive/deals/`, {
        id:selectedDeal.id,
        ...formData,
        value: Number(formData.value)
      }, { withCredentials: true });

      fetchDeals();
      resetForm();
      setIsEditOpen(false);
    } catch (err) {
      console.error("Update error:", err);
      toast.error("Failed to update deal");
    }
  };

  // Delete
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this deal?")) return;
    try {
      await api.delete(`/pipedrive/deals/${id}`, { withCredentials: true });
      fetchDeals();
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("Failed to delete deal");
    }
  };

  // Stage change
  const handleStageChange = async (dealId: string, newStage: string) => {
    try {
      await api.put(`/pipedrive/deals`, { id:dealId,stage: newStage }, { withCredentials: true });
      fetchDeals();
    } catch (err) {
      console.error("Stage change error:", err);
      toast.error("Failed to update stage");
    }
  };

  const openEdit = (deal: Deal) => {
    setSelectedDeal(deal);
    setFormData({
      title: deal.title,
      value: deal.value.toString(),
    });
    setIsEditOpen(true);
  };

  // Filtered deals
  const filteredDeals = deals.filter(deal => {
    const matchesSearch = deal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          deal.company.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStage = stageFilter === "all" || deal.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  const totalValue = filteredDeals.reduce((sum, deal) => sum + deal.value, 0);
  const weightedValue = filteredDeals.reduce((sum, deal) => sum + (deal.value * deal.probability / 100), 0);

  const getStageColor = (stage: string) => {
    switch(stage){
      case "Lead": return "bg-muted text-muted-foreground";
      case "Qualified": return "bg-primary/20 text-foreground";
      case "Proposal": return "bg-accent/20 text-foreground";
      case "Negotiation": return "bg-iris-warning/20 text-foreground";
      case "Won": return "bg-iris-success/20 text-foreground";
      case "Lost": return "bg-iris-error/20 text-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  }

  if (authLoading || loading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  return (
    <Layout>
      {/* Header */}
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

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 mb-6">
        <IrisCard delay={1} hover={false} contentClassName="h-full">
          <div className="flex flex-col md:flex-row items-center gap-3 text-center md:text-left">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-accent/10 flex items-center justify-center border border-accent/30">
              <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold font-display">{filteredDeals.length}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Total Deals</p>
            </div>
          </div>
        </IrisCard>
        <IrisCard delay={2} hover={false} contentClassName="h-full">
          <div className="flex flex-col md:flex-row items-center gap-3 text-center md:text-left">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-iris-success/10 flex items-center justify-center border border-iris-success/30">
              <DollarSign className="w-5 h-5 sm:w-6 sm:h-6 text-iris-success" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold font-display">${totalValue.toLocaleString()}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Total Value</p>
            </div>
          </div>
        </IrisCard>
        <IrisCard delay={3} hover={false} contentClassName="h-full">
          <div className="flex flex-col md:flex-row items-center gap-3 text-center md:text-left">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/30">
              <DollarSign className="w-5 h-5 sm:w-6 sm:h-6 text-foreground" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold font-display">${weightedValue.toLocaleString()}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Weighted Value</p>
            </div>
          </div>
        </IrisCard>
      </div>

      {/* Filters */}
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

      {/* Deals List */}
      <IrisCard delay={5} hover={false} fullHeight={false}>
        <div className="space-y-2 sm:space-y-3">
          {filteredDeals.length === 0 ? (
            <div className="text-center py-12">
              <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No deals found</p>
            </div>
          ) : (
            filteredDeals.map((deal) => (
              <div key={deal.id} className="p-3 sm:p-4 rounded-lg bg-secondary/30 border border-border/50 hover:border-accent/30 transition-all group/deal">
                {/* Mobile Layout */}
                <div className="lg:hidden space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center border border-accent/30">
                      <Building2 className="w-5 h-5 text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate">{deal.title}</h3>
                      <p className="text-xs text-muted-foreground truncate">{deal.company}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-base font-bold">${deal.value.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">{deal.status}%</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <User className="w-3 h-3" />
                      <span className="truncate">{deal.owner}</span>
                    </div>
                    <Select value={deal.stage} onValueChange={(value) => handleStageChange(deal.id, value)}>
                      <SelectTrigger className={`text-xs h-8 w-32 ${getStageColor(deal.stage)}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {stages.map(stage => (
                          <SelectItem key={stage} value={stage}>{stage}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Desktop Layout */}
                <div className="hidden lg:flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center border border-accent/30">
                      <Building2 className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{deal.title}</h3>
                      <p className="text-sm text-muted-foreground">{deal.owner}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right min-w-[120px]">
                      <p className="text-lg font-bold">${deal.value.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">status {deal.status}</p>
                    </div>

                    <Select value={deal.stage} onValueChange={(value) => handleStageChange(deal.id, value)}>
                      <SelectTrigger className={`w-[140px] ${getStageColor(deal.stage)}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {stages.map(stage => (
                          <SelectItem key={stage} value={stage}>{stage}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div className="flex items-center gap-1 opacity-0 group-hover/deal:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" className="hover:bg-secondary" onClick={() => openEdit(deal)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="!text-red-500 hover:!text-red-500 hover:bg-red-500/10"
                        onClick={() => handleDelete(deal.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </IrisCard>

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-accent" />
              Create New Deal
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Deal Name" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
            <Input placeholder="Value" type="number" value={formData.value} onChange={e => setFormData({...formData, value: e.target.value})} />
            
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} className="iris-glow">Create Deal</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="w-5 h-5 text-accent" />
              Edit Deal
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Deal Name" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
            <Input placeholder="Value" type="number" value={formData.value} onChange={e => setFormData({...formData, value: e.target.value})} />
            <Input placeholder="Owner" value={formData.owner_name} onChange={e => setFormData({...formData, owner_name: e.target.value})} />
            <Select value={formData.stage} onValueChange={value => setFormData({...formData, stage: value})}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {stages.map(stage => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdate} className="iris-glow">Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
