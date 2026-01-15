"use client";

import { Layout } from "../components/iris/Layout";
import { pageLoadAnimations } from '../animations';
import { GlassCard } from "../components/iris/GlassCard";
import { GlowBorderCard } from "../components/iris/GlowBorderCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { useRouter } from "next/navigation";
import { useAuth } from "../contexts/AuthContext";
import { PipedriveGuard } from "../contexts/PipedriveGuard";
import {
  Calendar, Plus, Search, Trash2, Edit, CheckCircle, Clock, Phone,
  Mail, Users, Video, Circle, Save
} from "lucide-react";
import { useCallback, useState, useEffect } from "react";
import api from "../lib/api";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "../components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "../components/ui/select";

interface Activity {
  id: string;
  subject: string;
  type: "call" | "email" | "meeting" | "task";
  description: string;
  date: string;
  time: string;
  done: boolean;
  contact?: string;
  due_date: string;
  owner_name: string;
  add_time: string;
}

const activityTypes = [
  { value: "call", label: "Call", icon: Phone },
  { value: "email", label: "Email", icon: Mail },
  { value: "meeting", label: "Meeting", icon: Users },
  { value: "task", label: "Task", icon: Circle },
];

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [formData, setFormData] = useState({
    title: "",
    type: "call" as Activity["type"],
    description: "",
    date: "",
    time: "",
    contact: ""
  });

  // Fetch activities
  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/pipedrive/activities", { withCredentials: true });
      console.log(res.data.data)
      setActivities(res.data.data || []);
    } catch (err) {
      console.error("Error fetching activities:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Auth + localStorage connection check
  useEffect(() => {
    if (!authLoading) {
      const connectedUserId = localStorage.getItem("pipedrive_connected_userId");
      if (!user && !connectedUserId) {
        router.push("/connect-pipedrive");
      } else {
        fetchActivities();
      }
    }
  }, [user, authLoading, router, fetchActivities]);

  const filteredActivities = activities.filter(activity => {
    const activityTitle = activity.subject || ""; // fallback if undefined
    const matchesSearch = activityTitle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === "all" || activity.type === filterType;
    const matchesStatus = filterStatus === "all" ||
      (filterStatus === "done" && activity.done) ||
      (filterStatus === "pending" && !activity.done);
    return matchesSearch && matchesType && matchesStatus;

  });

  const getTypeIcon = (type: string) => {
    const activityType = activityTypes.find(t => t.value === type);
    return activityType ? activityType.icon : Circle;
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "call": return "text-iris-success bg-iris-success/10 border-iris-success/30";
      case "email": return "text-primary bg-primary/10 border-primary/30";
      case "meeting": return "text-accent bg-accent/10 border-accent/30";
      case "task": return "text-iris-warning bg-iris-warning/10 border-iris-warning/30";
      default: return "text-muted-foreground bg-muted/10 border-muted/30";
    }
  };

  const resetForm = () => {
    setFormData({ title: "", type: "call", description: "", date: "", time: "", contact: "" });
    setSelectedActivity(null);
  };

  // CRUD Handlers
  const handleCreate = async () => {
    if (!formData.title.trim()) return;

    try {
      // Map to Pipedrive expected payload
      const payload = {
        subject: formData.title,
        type: formData.type,
        due_date: formData.date,
        due_time: formData.time || undefined,
        note: formData.description,
        // Optional: if you have person_id from contact list
        // person_id: getPersonIdByName(formData.contact)
      };

      const res = await api.post("/pipedrive/activities", payload, { withCredentials: true });
      setActivities([res.data, ...activities]); // backend returns created activity
      resetForm();
      setIsCreateOpen(false);
    } catch (error) {
      console.error("Error creating activity", error);
    }
  };


  const handleUpdate = async () => {
    if (!selectedActivity) return;
    try {
      const res = await api.put(`/pipedrive/activities/${selectedActivity.id}`, formData, { withCredentials: true });
      setActivities(activities.map(a => a.id === selectedActivity.id ? res.data : a));
      resetForm();
      setIsEditOpen(false);
    } catch (err) {
      console.error("Error updating activity:", err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete("/pipedrive/activities", {
        withCredentials: true,
        data: { id },
      });
      setActivities(activities.filter(a => a.id !== id));
    } catch (err) {
      console.error("Error deleting activity:", err);
    }
  };

  const toggleDone = (id: string) => {
    setActivities(activities.map(a => a.id === id ? { ...a, done: !a.done } : a));
  };

  const openEdit = (activity: Activity) => {
    setSelectedActivity(activity);
    setFormData({
      title: activity.subject,
      type: activity.type,
      description: activity.description,
      date: activity.date,
      time: activity.time,
      contact: activity.contact || ""
    });
    setIsEditOpen(true);
  };

  const pendingCount = activities.filter(a => !a.done).length;
  const doneCount = activities.filter(a => a.done).length;

  return (
    <PipedriveGuard>
      <Layout>
        {/* Header */}
        <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8 ${pageLoadAnimations.header}`}>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-3">
              <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-iris-warning" /> Activities
            </h1>
            <p className="text-muted-foreground">Create, update, and track your activities</p>
          </div>
          <Button className="iris-glow gap-2" onClick={() => { resetForm(); setIsCreateOpen(true); }}>
            <Plus className="w-4 h-4" /> New Activity
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6">
          <GlowBorderCard className={pageLoadAnimations.cardWithDelay(1)}>
            <GlassCard className="h-full" hover={false}>
              <div className="flex flex-col md:flex-row items-center md:items-center gap-3 md:gap-4 text-center md:text-left">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-iris-warning/10 flex items-center justify-center border border-iris-warning/30 flex-shrink-0">
                  <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-iris-warning" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Total</p>
                  <p className="text-xl sm:text-2xl font-bold font-display">{activities.length}</p>
                </div>
              </div>
            </GlassCard>
          </GlowBorderCard>
          <GlowBorderCard className={pageLoadAnimations.cardWithDelay(2)}>
            <GlassCard className="h-full" hover={false}>
              <div className="flex flex-col md:flex-row items-center md:items-center gap-3 md:gap-4 text-center md:text-left">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/30 flex-shrink-0">
                  <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Pending</p>
                  <p className="text-xl sm:text-2xl font-bold font-display">{pendingCount}</p>
                </div>
              </div>
            </GlassCard>
          </GlowBorderCard>
          <GlowBorderCard className={pageLoadAnimations.cardWithDelay(3)}>
            <GlassCard className="h-full" hover={false}>
              <div className="flex flex-col md:flex-row items-center md:items-center gap-3 md:gap-4 text-center md:text-left">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-iris-success/10 flex items-center justify-center border border-iris-success/30 flex-shrink-0">
                  <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-iris-success" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Done</p>
                  <p className="text-xl sm:text-2xl font-bold font-display">{doneCount}</p>
                </div>
              </div>
            </GlassCard>
          </GlowBorderCard>
          <GlowBorderCard className={pageLoadAnimations.cardWithDelay(4)}>
            <GlassCard className="h-full" hover={false}>
              <div className="flex flex-col md:flex-row items-center md:items-center gap-3 md:gap-4 text-center md:text-left">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-accent/10 flex items-center justify-center border border-accent/30 flex-shrink-0">
                  <Video className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Meetings</p>
                  <p className="text-xl sm:text-2xl font-bold font-display">{activities.filter(a => a.type === "meeting").length}</p>
                </div>
              </div>
            </GlassCard>
          </GlowBorderCard>
        </div>

        {/* Filters */}
        <div className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6`}>
          <div className="relative flex-1 sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search activities..."
              className="pl-10 bg-secondary/50 border-border/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="flex-1 sm:w-[150px] bg-secondary/50">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {activityTypes.map(type => (
                  <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="flex-1 sm:w-[150px] bg-secondary/50">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="done">Done</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Activities List */}
        <div className="space-y-2 sm:space-y-3">
          {filteredActivities.map((activity, i) => {
            const Icon = getTypeIcon(activity.type);
            return (
              <GlowBorderCard
                key={activity.id}
                className={`animate-scale-in ${activity.done ? 'opacity-60' : ''}`}
                style={{ animationDelay: `${0.1 + i * 0.05}s` }}
              >
                <GlassCard className="h-full group" hover={false}>
                  {/* Desktop & Mobile Layout */}
                  <div className="hidden md:flex items-center gap-4">
                    <button
                      onClick={() => toggleDone(activity.id)}
                      className={`w-6 h-6 flex-shrink-0 rounded-full border-2 flex items-center justify-center transition-colors ${activity.done
                        ? 'border-iris-success bg-iris-success'
                        : 'border-muted-foreground hover:border-iris-success'}`}
                    >
                      {activity.done && <CheckCircle className="w-4 h-4 text-white" />}
                    </button>
                    <div className={`w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center border ${getTypeColor(activity.type)}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className={`font-semibold ${activity.done ? 'line-through' : ''}`}>
                        {activity.subject}
                      </h3>
                      <p className="text-sm text-muted-foreground">Due Date :{activity.due_date}</p>
                    </div>
                    <div className="text-right min-w-[120px] flex-shrink-0">
                      <p className="text-sm font-medium whitespace-nowrap">{activity.add_time}</p>
                      <p className="text-xs text-muted-foreground whitespace-nowrap">{activity.owner_name}</p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground min-w-[140px] flex-shrink-0">
                      {activity.contact ? <><Users className="w-4 h-4" />{activity.contact}</> : <span className="opacity-0">No contact</span>}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" className="hover:bg-secondary" onClick={() => openEdit(activity)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" className="!text-red-500 hover:!text-red-500 hover:bg-red-500/10" onClick={() => handleDelete(activity.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </GlassCard>
              </GlowBorderCard>
            );
          })}
        </div>

        {filteredActivities.length === 0 && (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No activities found</p>
          </div>
        )}
        {/* Create Activity Dialog */}
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-iris-warning" />
                Create New Activity
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input placeholder="Title" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
              <Select value={formData.type} onValueChange={(v: Activity["type"]) => setFormData({ ...formData, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {activityTypes.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Textarea placeholder="Description" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
              <Input type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
              <Input type="time" value={formData.time} onChange={e => setFormData({ ...formData, time: e.target.value })} />
              <Input placeholder="Contact (optional)" value={formData.contact} onChange={e => setFormData({ ...formData, contact: e.target.value })} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} className="bg-iris-warning text-white">Create</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Activity Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-iris-warning" />
                Edit Activity
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input placeholder="Title" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
              <Select value={formData.type} onValueChange={(v: Activity["type"]) => setFormData({ ...formData, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {activityTypes.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Textarea placeholder="Description" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
              <Input type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
              <Input type="time" value={formData.time} onChange={e => setFormData({ ...formData, time: e.target.value })} />
              <Input placeholder="Contact (optional)" value={formData.contact} onChange={e => setFormData({ ...formData, contact: e.target.value })} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
              <Button onClick={handleUpdate} className="bg-iris-warning text-white flex items-center gap-2">
                <Save className="w-4 h-4" /> Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Layout>
    </PipedriveGuard>
  );
}