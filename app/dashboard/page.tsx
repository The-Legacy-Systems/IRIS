"use client"

import { Layout } from "../components/iris/Layout";
import { DigitalClock } from "../components/iris/DigitalClock";
import { WidgetCard } from "../components/iris/WidgetCard";
import { GlassCard } from "../components/iris/GlassCard";
import { GlowBorderCard } from "../components/iris/GlowBorderCard";
import { Button } from "../components/ui/button";
import api from "../lib/api";
import PageLoader from "../components/PageLoader";
import {
  Mail,
  FileText,
  Sheet,
  HardDrive,
  CheckSquare,
  TrendingUp,
  Users,
  Calendar,
  MessageSquare,
  ExternalLink,
  Mic,
  GitBranch,
  Folder,
  CalendarDays
} from "lucide-react";
import Link from "next/link";
import { pageLoadAnimations } from '../animations';
import { useState, useEffect } from 'react';
import { Toaster } from "sonner";

const motivationalQuotes = [
  "Every accomplishment starts with the decision to try.",
  "Success is not final, failure is not fatal: it is the courage to continue that counts.",
  "Believe you can and you're halfway there.",
  "The future depends on what you do today.",
  "Your limitation—it's only your imagination.",
  "Great things never come from comfort zones.",
  "Dream it. Wish it. Do it.",
  "Success doesn't just find you. You have to go out and get it.",
  "The harder you work for something, the greater you'll feel when you achieve it.",
  "Dream bigger. Do bigger.",
  "Don't stop when you're tired. Stop when you're done.",
  "Wake up with determination. Go to bed with satisfaction.",
  "Do something today that your future self will thank you for.",
  "Little things make big days.",
  "It's going to be hard, but hard does not mean impossible.",
  "Don't wait for opportunity. Create it.",
  "Sometimes we're tested not to show our weaknesses, but to discover our strengths.",
  "The key to success is to focus on goals, not obstacles.",
  "Dream it. Believe it. Build it.",
  "Your passion is waiting for your courage to catch up.",
];

// Interfaces for Type Safety
interface Email { from: string; subject: string; time: string; unread: boolean; }
interface DriveFile { name: string; size: string; }
interface Doc { type: string; name: string; updated: string; }
interface SheetData { name: string; updated: string; }
interface CalendarEvent { type: string; title: string; time: string; }
interface Pipeline { name: string; deals: number; value: string; }
interface Deal { name: string; value: string; stage: string; }
interface Activity { title: string; time: string; type: 'important' | 'normal'; }
interface Task { id: string | number; text: string; done: boolean; }
interface ContactStats { total: number; weekly_growth: number; }


export default function Dashboard() {
  const [motivationalQuote, setMotivationalQuote] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);

  // API Data States
  const [emails, setEmails] = useState<Email[]>([]);
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [contactsStats, setContactsStats] = useState<ContactStats>({ total: 0, weekly_growth: 0 });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");



  useEffect(() => {
    // Get a random motivational quote for this session
    const randomIndex = Math.floor(Math.random() * motivationalQuotes.length);
    setMotivationalQuote(motivationalQuotes[randomIndex]);
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const toggleTask = async (index: number) => {
    const taskToUpdate = tasks[index];
    const newStatus = !taskToUpdate.done;

    // 1. Optimistic UI Update (Pehle screen par change kar dein taaki app slow na lage)
    const updatedTasks = [...tasks];
    updatedTasks[index] = { ...taskToUpdate, done: newStatus };
    setTasks(updatedTasks);

    try {
      // 2. Backend API Call
      // फर्ज़ करें aapki API id use karti hai: /tasks/:id
      await api.patch(`/tasks/${taskToUpdate.id}`, {
        done: newStatus
      });
    } catch (err) {
      console.error("Failed to update task:", err);
      // 3. Rollback agar error aaye (Wapis purani state par le aayein)
      setTasks(tasks);
      alert("Could not sync task with server.");
    }
  };

  // Fetch all data from API
  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        const [
          pipelinesRes,
          dealsRes,
          contactsRes,
          activitiesRes,
          tasksRes
        ] = await Promise.all([
          api.get("/pipedrive/pipelines"),
          api.get("/pipedrive/deals"),
          api.get("/pipedrive/contacts"),
          api.get("/pipedrive/activities"),
          api.get("/google/tasks"),
        ]);
        const calendarRes = await api.get('/google/calendar/list');
        const sheetsRes = await api.get('/google/sheets/list');
        const docsRes = await api.get('/google/docs/list');
        const driveRes = await api.get('/google/drive/list');
        const emailsRes = await fetch("/api/google/gmail", {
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
        console.log("this was result", emailsRes,
          driveRes.data.data.files,
          docsRes.data.files,
          sheetsRes.data.files,
          calendarRes.data.events,
          pipelinesRes,
          dealsRes.data.data,
          contactsRes,
          activitiesRes,
          tasksRes.data.data)
        const data = await emailsRes.json();
        setEmails(data.data ?? []);
        setDriveFiles(driveRes.data.data.files ?? []);
        setDocs(Array.isArray(data) ? data : docsRes.data.files ?? []);
        setSheets(sheetsRes.data.files ?? []);
        setCalendarEvents(calendarRes.data.events ?? []);
        setPipelines(pipelinesRes.data.data ?? []);
        setDeals(dealsRes.data.data ?? []);
        const contacts = contactsRes.data?.data ?? [];

        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        const weeklyGrowth = contacts.filter((c: any) => {
          return new Date(c.add_time.replace(" ", "T")) >= oneWeekAgo;
        }).length;

        setContactsStats({
          total: contacts.length,
          weekly_growth: weeklyGrowth,
        });


        setActivities(activitiesRes.data.data ?? []);
        setTasks(tasksRes.data.data ?? []);

      } catch (err) {
        console.error(err);
        setError("Failed to fetch dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, []);

  return (
    <>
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
        <div className={`mb-6 sm:mb-8 ${pageLoadAnimations.header}`}>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2">
            {getGreeting()},
          </h1>
          {motivationalQuote && (
            <p className="text-muted-foreground/80 text-sm sm:text-base mt-2 italic">
              "{motivationalQuote}"
            </p>
          )}
        </div>

        {/* Clock & Quick Action */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <GlowBorderCard className="lg:col-span-2">
            <GlassCard className={`h-full flex flex-col sm:flex-row lg:flex-col 2xl:flex-row items-center justify-between lg:justify-center 2xl:justify-between gap-2 sm:gap-4 lg:gap-6 2xl:gap-4 ${pageLoadAnimations.headerWithDelay(1)}`} hover={false}>
              <DigitalClock />
              <Link href="/chat" className="w-full sm:w-auto">
                <Button size="lg" className="iris-glow gap-2 btn-animated hover-glow w-full sm:w-auto">
                  <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="text-sm sm:text-base">Chat with IRIS</span>
                </Button>
              </Link>
            </GlassCard>
          </GlowBorderCard>

          <GlowBorderCard>
            <GlassCard className={`h-full ${pageLoadAnimations.headerWithDelay(2)} flex flex-col items-center justify-center text-center`} glowColor="none" hover={false}>
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 border border-primary/30 animate-pulse-glow">
                <Mic className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-display text-lg font-semibold mb-2">Voice Mode</h3>
              <p className="text-sm text-muted-foreground mb-4">Talk to IRIS hands-free</p>
              <Link href="/chat">
                <Button variant="outline" size="sm" className="border-primary/50 hover:bg-primary/10 btn-animated">
                  Start Voice Chat
                </Button>
              </Link>
            </GlassCard>
          </GlowBorderCard>
        </div>

        {/* Google Workspace Widgets */}
        <h2 className={`font-display text-lg sm:text-xl font-bold mb-4 flex items-center gap-2 ${pageLoadAnimations.headerWithDelay(3)}`}>
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          Google Workspace
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
          {/* Gmail Widget */}
          <WidgetCard
            title="Gmail"
            icon={Mail}
            className={pageLoadAnimations.cardWithDelay(4)}
            viewAllLink="/gmail"
          >
            <div className="space-y-2 sm:space-y-3">
              {emails.slice(0, 3).map((email, i) => (
                <div key={i} className="flex items-start gap-2 sm:gap-3 p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-all duration-200 hover:translate-x-1">
                  <div className={`w-2 h-2 rounded-full mt-1 sm:mt-2 flex-shrink-0 ${email.unread ? 'bg-primary animate-pulse' : 'bg-muted'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs sm:text-sm truncate ${email.unread ? 'font-semibold' : ''}`}>{email.from}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0">{email.time}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">{email.subject}</p>
                  </div>
                </div>
              ))}
            </div>
          </WidgetCard>

          {/* Google Drive Widget */}
          <WidgetCard
            title="Google Drive"
            icon={HardDrive}
            className={pageLoadAnimations.cardWithDelay(5)}
            iconColor="text-iris-success"
            viewAllLink="/googledrive"
          >
            <div className="space-y-2 sm:space-y-3">
              {driveFiles.slice(0, 3).map((file, i) => (
                <div key={i} className="flex items-center gap-2 sm:gap-3 p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-all duration-200 hover:translate-x-1">
                  <Folder className="w-4 h-4 text-iris-success flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm truncate">{file.name}</p>
                    <span className="text-xs text-muted-foreground">{file.size}</span>
                  </div>
                  <ExternalLink className="w-4 h-4 text-muted-foreground transition-transform hover:scale-110" />
                </div>
              ))}
            </div>
          </WidgetCard>

          {/* Docs & Sheets Widget */}
          <WidgetCard
            title="Recent Documents"
            icon={FileText}
            className={pageLoadAnimations.cardWithDelay(6)}
            viewAllLink="/googledocs"
          >
            <div className="space-y-2 sm:space-y-3">
              {docs.slice(0, 3).map((doc, i) => (
                <div key={i} className="flex items-center gap-2 sm:gap-3 p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-all duration-200 hover:translate-x-1">
                  {doc.type === 'doc' ? (
                    <FileText className="w-4 h-4 text-primary" />
                  ) : (
                    <Sheet className="w-4 h-4 text-iris-success" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm truncate">{doc.name}</p>
                    <span className="text-xs text-muted-foreground">{doc.updated}</span>
                  </div>
                  <ExternalLink className="w-4 h-4 text-muted-foreground transition-transform hover:scale-110" />
                </div>
              ))}
            </div>
          </WidgetCard>

          {/* Google Sheets Widget */}
          <WidgetCard
            title="Google Sheets"
            icon={Sheet}
            className={pageLoadAnimations.cardWithDelay(7)}
            iconColor="text-iris-success"
            viewAllLink="/googlesheets"
          >
            <div className="space-y-2 sm:space-y-3">
              {sheets.length > 0 ? (
                sheets.slice(0, 3).map((sheet, i) => (
                  <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-all duration-200 hover:translate-x-1">
                    <Sheet className="w-4 h-4 text-iris-success" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{sheet.name}</p>
                      <span className="text-xs text-muted-foreground">Updated {sheet.updated}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground p-2">No recent sheets found.</p>
              )}
            </div>
          </WidgetCard>

          {/* Google Calendar Widget */}
          <WidgetCard
            title="Google Calendar"
            icon={CalendarDays}
            className={pageLoadAnimations.cardWithDelay(8)}
            iconColor="text-iris-warning"
            viewAllLink="/googlecalendar"
          >
            <div className="space-y-2 sm:space-y-3">
              {calendarEvents.slice(0, 3).map((event, i) => (
                <div key={i} className="flex items-center gap-2 sm:gap-3 p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-all duration-200 hover:translate-x-1">
                  <div className={`w-1 h-8 rounded-full ${event.type === 'call' ? 'bg-primary' : 'bg-iris-warning'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm truncate">{event.summary}</p>
                    <span className="text-xs text-muted-foreground">{event.start.dateTime}</span>
                  </div>
                </div>
              ))}
            </div>
          </WidgetCard>

          {/* Tasks Widget */}
          <WidgetCard
            title="Tasks"
            icon={CheckSquare}
            className={pageLoadAnimations.cardWithDelay(8)}
            viewAllLink="/tasks"
          >
            <div className="space-y-2">
              {loading ? (
                <div className="p-4 text-center text-xs text-muted-foreground animate-pulse">Syncing tasks...</div>
              ) : tasks.length > 0 ? (
                tasks.slice(0, 3).map((task, i) => (
                  <div
                    key={task.id || i} // ID use karna behtar hai
                    className="group flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-all duration-200"
                    onClick={() => toggleTask(i)}
                  >
                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${task.done ? 'bg-primary border-primary' : 'border-muted-foreground group-hover:border-primary'
                      }`}>
                      {task.done && <span className="text-white text-[10px]">✓</span>}
                    </div>
                    <span className={`text-sm ${task.done ? 'line-through text-muted-foreground italic' : ''}`}>
                      {task.subject}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground p-2">No tasks found.</p>
              )}
            </div>
          </WidgetCard>
        </div>

        {/* Pipedrive Widgets */}
        <h2 className={`font-display text-lg sm:text-xl font-bold mb-4 mt-6 sm:mt-8 flex items-center gap-2 ${pageLoadAnimations.headerWithDelay(8)}`}>
          <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
          Pipedrive CRM
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 2xl:grid-cols-4 gap-4 sm:gap-6">
          {/* Pipelines Widget */}
          <WidgetCard
            title="Pipelines"
            icon={GitBranch}
            iconColor="text-accent"
            className={pageLoadAnimations.cardWithDelay(8)}
            viewAllLink="/pipelines"
          >
            <div className="space-y-2 sm:space-y-3">
              {pipelines.slice(0, 3).map((pipeline, i) => (
                <div key={i} className="p-3 rounded-lg bg-secondary/30 border border-border/50 hover:border-accent/30 cursor-pointer transition-all duration-200 hover:-translate-y-0.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium truncate">{pipeline.name}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{pipeline.deals} deals</span>
                    <span className="font-semibold text-accent">{pipeline.value}</span>
                  </div>
                </div>
              ))}
            </div>
          </WidgetCard>

          {/* Deals Widget */}
          <WidgetCard
            title="Active Deals"
            icon={TrendingUp}
            iconColor="text-accent"
            className={pageLoadAnimations.cardWithDelay(8)}
            viewAllLink="/deals"
          >
            <div className="space-y-2 sm:space-y-3">
              {deals.slice(0, 3).map((deal, i) => (
                <div key={i} className="p-3 rounded-lg bg-secondary/30 border border-border/50 hover:border-accent/30 cursor-pointer transition-all duration-200 hover:-translate-y-0.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium truncate">{deal.owner_name}</span>
                    <span className="text-sm font-bold text-accent">${deal.value}</span>
                  </div>
                  <span className="text-xs text-muted-foreground px-2 py-0.5 rounded bg-secondary">{deal.status}</span>
                </div>
              ))}
            </div>
          </WidgetCard>

          {/* Contacts Widget */}
          <WidgetCard
            title="Recent Contacts"
            icon={Users}
            iconColor="text-iris-pink"
            className={pageLoadAnimations.fadeWithDelay(8)}
            viewAllLink="/contacts"
          >
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="w-16 h-16 rounded-full bg-iris-pink/10 flex items-center justify-center mb-4 border border-iris-pink/30">
                <Users className="w-8 h-8 text-iris-pink" />
              </div>
              <p className="text-2xl font-bold font-display mb-1">{contactsStats?.total?.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Total Contacts</p>
              <p className="text-xs text-iris-success mt-2">+{contactsStats.weekly_growth} this week</p>
            </div>
          </WidgetCard>

          {/* Activities Widget */}
          <WidgetCard
            title="Today's Activities"
            icon={Calendar}
            iconColor="text-iris-warning"
            className={pageLoadAnimations.fadeWithDelay(8)}
            viewAllLink="/activities"
          >
            <div className="space-y-2 sm:space-y-3">
              {activities.length > 0 ? (
                activities.slice(0, 3).map((activity, i) => (
                  <div key={i} className="flex items-center gap-3 p-2 rounded-lg bg-secondary/30 border border-border/50">
                    <div className={`w-1 h-10 rounded-full ${activity.type === 'important' ? 'bg-iris-warning' : 'bg-primary'}`} />
                    <div>
                      <p className="text-sm font-medium">{activity.subject}</p>
                      <p className="text-xs text-muted-foreground">{activity.due_date}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground p-2">No activities for today.</p>
              )}
            </div>
          </WidgetCard>
        </div>
      </Layout>
    </>
  );
}
