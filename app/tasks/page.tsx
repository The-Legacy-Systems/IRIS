"use client"

import { Layout } from "../components/iris/Layout";
import { IrisCard } from "../components/iris/IrisCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { useEffect, useMemo } from "react";
import {
  CheckSquare,
  Plus,
  Trash2,
  Calendar,
  Tag,
  Filter,
  Clock,
  User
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
import api from "../lib/api";

interface Task {
  id: string;
  text: string;
  description?: string;
  done: boolean;
  priority: "low" | "medium" | "high";
  dueDate?: string;
  category: string;
  assignedTo?: string;
}

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>("All");
  const [isCreating, setIsCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newTask, setNewTask] = useState({
    text: "",
    description: "",
    priority: "medium" as "low" | "medium" | "high",
    dueDate: "",
    category: "Work"
  });

  const fetchTasks = async () => {
    try {
      const res = await api.get("/google/tasks");
      const apiTasks = res.data?.data?.tasks || [];

      // Map Google Tasks API to your Task interface
      const list: Task[] = apiTasks.map((t: any) => ({
        id: t.id,
        text: t.title || "Untitled Task",
        description: t.notes || "",
        done: t.status === "completed",
        priority: "medium", // default, Google Tasks doesn't have this
        dueDate: t.due ? new Date(t.due).toLocaleDateString() : "",
        category: "Work", // default category
        assignedTo: ""
      }));

      setTasks(list);
    } catch (error) {
      toast.error("Failed to load tasks");
      setTasks([]);
    }
  };



  useEffect(() => {
    fetchTasks();
  }, []);

  const categories = useMemo(() => {
    return [
      "All",
      ...Array.from(
        new Set(tasks.map(t => t.category).filter(Boolean))
      )
    ];
  }, [tasks]);


  const filteredTasks = filterCategory === "All"
    ? tasks
    : tasks.filter(t => t.category === filterCategory);

  const completedCount = tasks.filter(t => t.done).length;
  const pendingCount = tasks.filter(t => !t.done).length;

  const handleToggleTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    await api.put(`/google/tasks/${taskId}`, { done: !task.done });

    setTasks(tasks.map(t =>
      t.id === taskId ? { ...t, done: !t.done } : t
    ));

    toast.success(task.done ? "Marked pending" : "Completed");
  };


  const handleDeleteTask = async (taskId: string) => {
    const backup = tasks.find(t => t.id === taskId);
    if (!backup) return;
    setDeletingId(taskId);

    try {
      await api.delete(`/google/tasks/${taskId}`);

      setTasks(prev => prev.filter(t => t.id !== taskId));

      toast("Task deleted", {
        action: {
          label: "Undo",
          onClick: async () => {
            try {
              const res = await api.post("/google/tasks", {
                title: backup.text,
                notes: backup.description,
              });
              fetchTasks();
            } catch {
              toast.error("Failed to restore task");
            }
          },
        },
      });
    } catch (error) {
      toast.error("Could not delete task");
    } finally {
      setDeletingId(null);
    }
  };


  const handleCreateTask = async () => {
    if (!newTask.text.trim()) {
      toast.error("Task name is required");
      return;
    }
    setIsCreating(true);
    const toastId = toast.loading("Creating task...");
    try {
      const res = await api.post("/google/tasks", newTask);

      const createdTaskFromApi = res.data?.data || res.data;
      const mappedTask: Task = {
        id: createdTaskFromApi.id,
        text: createdTaskFromApi.title || newTask.text,
        description: createdTaskFromApi.notes || newTask.description,
        done: false,
        priority: newTask.priority,
        dueDate: newTask.dueDate,
        category: newTask.category,
      };

      setTasks(prev => [mappedTask, ...prev]);
      setIsNewTaskOpen(false);
      setNewTask({ text: "", description: "", priority: "medium", dueDate: "", category: "Work" });
      toast.success("Task created 🎉", { id: toastId });
    } catch (error) {
      toast.error("Failed to create task", { id: toastId });
    } finally {
      setIsCreating(false);
    }
  };


  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "text-iris-error";
      case "medium": return "text-iris-warning";
      case "low": return "text-iris-success";
      default: return "text-muted-foreground";
    }
  };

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
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8 animate-fade-in">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-3">
            <CheckSquare className="w-6 h-6 sm:w-8 sm:h-8 text-accent" />
            Tasks
          </h1>
          <p className="text-muted-foreground">{pendingCount} pending, {completedCount} completed</p>
        </div>
        <Button className="iris-glow gap-2 btn-animated hover:cursor-pointer" onClick={() => setIsNewTaskOpen(true)}>
          <Plus className="w-4 h-4" />
          New Task
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 md:gap-6 mb-6 sm:mb-8">
        <IrisCard hover={false} delay={2}>
          <div className="flex flex-col md:flex-row items-center md:items-center gap-3 md:gap-4 text-center md:text-left">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-accent/10 flex items-center justify-center border border-accent/30 flex-shrink-0">
              <CheckSquare className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold">{tasks.length}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Total Tasks</p>
            </div>
          </div>
        </IrisCard>

        <IrisCard hover={false} delay={3}>
          <div className="flex flex-col md:flex-row items-center md:items-center gap-3 md:gap-4 text-center md:text-left">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-iris-warning/10 flex items-center justify-center border border-iris-warning/30 flex-shrink-0">
              <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-iris-warning" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold">{pendingCount}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Pending</p>
            </div>
          </div>
        </IrisCard>

        <IrisCard hover={false} delay={4}>
          <div className="flex flex-col md:flex-row items-center md:items-center gap-3 md:gap-4 text-center md:text-left">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-iris-success/10 flex items-center justify-center border border-iris-success/30 flex-shrink-0">
              <CheckSquare className="w-5 h-5 sm:w-6 sm:h-6 text-iris-success" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold">{completedCount}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Completed</p>
            </div>
          </div>
        </IrisCard>
      </div>

      {/* Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4 sm:mb-6 animate-fade-in" style={{ animationDelay: "0.15s" }}>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Filter:</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {categories.map((category) => (
            <Button
              key={category}
              variant={filterCategory === category ? "secondary" : "ghost"}
              size="sm"
              className="btn-animated text-xs sm:text-sm hover:cursor-pointer"
              onClick={() => setFilterCategory(category)}
            >
              {category}
            </Button>
          ))}
        </div>
      </div>

      {/* Tasks List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Tasks */}
        <IrisCard
          delay={5}
          hover={false}
          title={
            <h2 className="font-display text-xs sm:text-sm font-semibold uppercase tracking-wider mb-3 sm:mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-iris-warning" />
              Pending Tasks
            </h2>
          }
        >
          <div className="space-y-2 sm:space-y-3">
            {filteredTasks.filter(t => !t.done).map((task) => (
              <div
                key={task.id}
                className="p-3 sm:p-4 rounded-lg bg-secondary/30 border border-border/50 hover:border-primary/30 transition-all cursor-pointer"
                onClick={() => setSelectedTask(task)}
              >
                <div className="flex items-start gap-2 sm:gap-3 flex-nowrap">
                  <button
                    onClick={(e) => { e.stopPropagation(); handleToggleTask(task.id); }}
                    className={`w-5 h-5 flex-shrink-0 rounded border transition-all mt-0.5 hover:cursor-pointer ${task.done
                      ? 'bg-primary border-primary'
                      : 'border-muted-foreground hover:border-primary'
                      } flex items-center justify-center`}
                  >
                    {task.done && <span className="text-xs text-primary-foreground">✓</span>}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium mb-1 text-sm sm:text-base">{task.text}</p>
                    <div className="flex items-center gap-2 sm:gap-3 text-xs text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1 whitespace-nowrap">
                        <Calendar className="w-3 h-3 flex-shrink-0" />
                        {task.dueDate}
                      </span>
                      {task.assignedTo && (
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          <User className="w-3 h-3 flex-shrink-0" />
                          {task.assignedTo}
                        </span>
                      )}
                      <span className="flex items-center gap-1 whitespace-nowrap">
                        <Tag className="w-3 h-3 flex-shrink-0" />
                        {task.category}
                      </span>
                      <span className={`font-medium whitespace-nowrap ${getPriorityColor(task.priority)}`}>
                        {task.priority}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="!text-red-500 hover:!text-red-500 hover:bg-red-500/10 h-8 w-8 p-0 flex-shrink-0 hover:cursor-pointer"
                    disabled={deletingId === task.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTask(task.id);
                    }}
                  >
                    {deletingId === task.id ? (
                      <div className="h-4 w-4 border-2 border-red-500/30 border-t-red-500 rounded-full animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {filteredTasks.filter(t => !t.done).length === 0 && (
            <div className="text-center py-8">
              <CheckSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No pending tasks</p>
            </div>
          )}
        </IrisCard>

        {/* Completed Tasks */}
        <IrisCard
          delay={6}
          hover={false}
          title={
            <h2 className="font-display text-xs sm:text-sm font-semibold uppercase tracking-wider mb-3 sm:mb-4 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-iris-success" />
              Completed Tasks
            </h2>
          }
        >
          <div className="space-y-2 sm:space-y-3">
            {filteredTasks.filter(t => t.done).map((task) => (
              <div
                key={task.id}
                className="p-4 rounded-lg bg-secondary/30 border border-border/50 hover:border-primary/30 transition-all cursor-pointer opacity-60"
                onClick={() => setSelectedTask(task)}
              >
                <div className="flex items-start gap-3 flex-nowrap">
                  <button
                    onClick={(e) => { e.stopPropagation(); handleToggleTask(task.id); }}
                    className="w-5 h-5 flex-shrink-0 rounded border bg-primary border-primary flex items-center justify-center mt-0.5 hover:cursor-pointer"
                  >
                    <span className="text-xs text-primary-foreground">✓</span>
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium mb-1 line-through">{task.text}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1 whitespace-nowrap">
                        <Calendar className="w-3 h-3 flex-shrink-0" />
                        {task.dueDate}
                      </span>
                      {task.assignedTo && (
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          <User className="w-3 h-3 flex-shrink-0" />
                          {task.assignedTo}
                        </span>
                      )}
                      <span className="flex items-center gap-1 whitespace-nowrap">
                        <Tag className="w-3 h-3 flex-shrink-0" />
                        {task.category}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="!text-red-500 hover:!text-red-500 hover:bg-red-500/10 h-8 w-8 p-0 flex-shrink-0 hover:cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); handleDeleteTask(task.id); }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {filteredTasks.filter(t => t.done).length === 0 && (
            <div className="text-center py-8">
              <CheckSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No completed tasks</p>
            </div>
          )}
        </IrisCard>
      </div>

      {/* New Task Dialog */}
      <Dialog open={isNewTaskOpen} onOpenChange={setIsNewTaskOpen}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-accent" />
              Create New Task
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Task Name</label>
              <Input
                placeholder="Enter task name..."
                value={newTask.text}
                onChange={(e) => setNewTask({ ...newTask, text: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Description</label>
              <Textarea
                placeholder="Add task description..."
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">Priority</label>
                <select
                  value={newTask.priority}
                  onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as "low" | "medium" | "high" })}
                  className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border/50 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">Category</label>
                <Input
                  placeholder="e.g., Work"
                  value={newTask.category}
                  onChange={(e) => setNewTask({ ...newTask, category: e.target.value })}
                  className="bg-secondary/50"
                />
              </div>
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Due Date</label>
              <Input
                placeholder="e.g., Today, Tomorrow"
                value={newTask.dueDate}
                onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
          </div>
          <DialogFooter>
            <Button className=" hover:cursor-pointer" variant="outline" onClick={() => setIsNewTaskOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateTask} className="iris-glow hover:cursor-pointer">
              {isCreating ? (
                <div className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating...
                </div>
              ) : "Create Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Task Details Dialog */}
      <Dialog open={!!selectedTask} onOpenChange={() => setSelectedTask(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-accent" />
              Task Details
            </DialogTitle>
          </DialogHeader>
          {selectedTask && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-lg mb-2">{selectedTask.text}</h3>
                <p className="text-sm text-muted-foreground">{selectedTask.description || "No description provided"}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Priority:</span>
                  <span className={`ml-2 font-medium ${getPriorityColor(selectedTask.priority)}`}>
                    {selectedTask.priority}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Category:</span>
                  <span className="ml-2 font-medium">{selectedTask.category}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Due Date:</span>
                  <span className="ml-2 font-medium">{selectedTask.dueDate}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Status:</span>
                  <span className="ml-2 font-medium">{selectedTask.done ? "Completed" : "Pending"}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button className=" hover:cursor-pointer" variant="outline" onClick={() => setSelectedTask(null)}>Close</Button>
            {selectedTask && (
              <Button
                onClick={() => {
                  handleToggleTask(selectedTask.id);
                  setSelectedTask(null);
                }}
                className="iris-glow hover:cursor-pointer"
              >
                {selectedTask.done ? "Mark as Pending" : "Mark as Complete"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
