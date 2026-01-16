"use client"

import { Layout } from "../components/iris/Layout";
import { pageLoadAnimations } from '../animations';
import { IrisCard } from "../components/iris/IrisCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import {
  Calendar as CalendarIcon,
  Plus,
  Trash2,
  Edit,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Save,
  Search
} from "lucide-react";
import { useEffect, useState } from "react";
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
import { cn } from "../lib/utils";
import api from "../lib/api";
import { toast, Toaster } from "sonner";

interface CalendarEvent {
  id: string;                       // event.id from Google Calendar
  summary: string;                  // event.summary (title of the event)
  description?: string;             // event.description (optional)
  start: { dateTime?: string; date?: string };    // event.start.dateTime or event.start.date for all-day events
  end?: { dateTime?: string; date?: string };     // event.end.dateTime or event.end.date
  location?: string;                // event.location (optional)
  attendees?: { email: string }[]; // event.attendees (optional)
  colorId?: string;                 // event.colorId (optional)
  htmlLink?: string;                // event.htmlLink (optional, link to Google Calendar)
  created?: string;                 // event.created timestamp
  updated?: string;                 // event.updated timestamp
}


const eventColors = [
  { value: "primary", label: "Blue", class: "bg-primary" },
  { value: "accent", label: "Purple", class: "bg-accent" },
  { value: "iris-success", label: "Green", class: "bg-iris-success" },
  { value: "iris-warning", label: "Yellow", class: "bg-iris-warning" },
  { value: "iris-pink", label: "Pink", class: "bg-iris-pink" },
  { value: "iris-error", label: "Red", class: "bg-iris-error" },
];

const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function GoogleCalendar() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"month" | "week" | "day">("week");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAvailabilityOpen, setIsAvailabilityOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [availabilityDate, setAvailabilityDate] = useState<string>("");
  const [availabilityMonth, setAvailabilityMonth] = useState(new Date());

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: "",
    startTime: "",
    endTime: "",
    location: "",
    attendees: "",
    color: "primary"
  });

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await api.get('/google/calendar/list');
        console.log(response)
        setEvents(response.data.events);
      } catch (error) {
        console.error("Error fetching events:", error);
      }
    };
    fetchEvents();
  }, []);

  const getColorClass = (color: string) => {
    switch (color) {
      case "primary": return "bg-primary";
      case "accent": return "bg-accent";
      case "iris-success": return "bg-iris-success";
      case "iris-warning": return "bg-iris-warning";
      case "iris-pink": return "bg-iris-pink";
      case "iris-error": return "bg-iris-error";
      default: return "bg-primary";
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];

    // Add empty days for padding
    for (let i = 0; i < firstDay.getDay(); i++) {
      days.push(null);
    }

    // Add actual days
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }

    return days;
  };

  const getWeekDays = (date: Date) => {
    const startOfWeek = new Date(date);
    startOfWeek.setDate(date.getDate() - date.getDay());

    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      days.push(day);
    }
    return days;
  };

  const getEventsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    console.log("the evnets array is", events)
    return events.filter(event => {
      const start = event.start?.dateTime || event.start?.date;
      if (!start) return false; // skip events with no start
      const startDate = new Date(start);
      if (isNaN(startDate.getTime())) return false; // invalid date
      return startDate.toISOString().split('T')[0] === dateStr;
    });
  };




  const handleCreate = async () => {
    if (!formData.title || !formData.date) {
      toast.error("Title and date are required");
      return;
    }

    try {
      const payload = {
        summary: formData.title,
        description: formData.description,
        location: formData.location,
        start: {
          dateTime: `${formData.date}T${formData.startTime}:00`
        },
        end: {
          dateTime: `${formData.date}T${formData.endTime}:00`
        },
        attendees: formData.attendees
          ? formData.attendees.split(",").map(email => ({ email }))
          : [],
        colorId: formData.color
      };

      const res = await api.post("/google/calendar/create", payload);

      setEvents(prev => [...prev, res.data]);
      setIsCreateOpen(false);
      resetForm();

      toast.success("Event created successfully 🎉");
    } catch (err) {
      console.error(err);
      toast.error("Failed to create event");
    }
  };


  const handleUpdate = async () => {
    if (!selectedEvent) return;

    if (formData.startTime >= formData.endTime) {
      toast.warning("End time must be after start time");
      return;
    }

    try {
      const payload = {
        ...formData,
        attendees: formData.attendees
          ? formData.attendees.split(",").map(a => a.trim())
          : [],
      };

      const res = await api.put(`/google/calender/update/${selectedEvent.id}`, payload);

      setEvents(events.map(e =>
        e.id === selectedEvent.id ? { ...res.data, id: res.data._id } : e
      ));

      setIsEditOpen(false);
      resetForm();

      toast.success("Event updated");
    } catch {
      toast.error("Failed to update event");
    }
  };


  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/google/calendar/delete/${id}`);
      setEvents(events.filter(event => event.id !== id));
      setIsEditOpen(false);

      toast.success("Event deleted");
    } catch {
      toast.error("Failed to delete event");
    }
  };



  const openCreate = (date?: Date) => {
    resetForm();
    if (date) {
      setFormData(prev => ({ ...prev, date: date.toISOString().split('T')[0] }));
    }
    setIsCreateOpen(true);
  };

  const openEdit = (event: CalendarEvent) => {
    setSelectedEvent(event);

    const start = event.start?.dateTime || event.start?.date;
    const end = event.end?.dateTime || event.end?.date;

    setFormData({
      title: event.summary,
      description: event.description || "",
      date: start?.split("T")[0] || "",
      startTime: start?.split("T")[1]?.slice(0, 5) || "",
      endTime: end?.split("T")[1]?.slice(0, 5) || "",
      location: event.location || "",
      attendees: event.attendees?.map(a => a.email).join(", ") || "",
      color: event.colorId || "primary"
    });

    setIsEditOpen(true);
  };


  const resetForm = () => {
    setFormData({ title: "", description: "", date: "", startTime: "", endTime: "", location: "", attendees: "", color: "primary" });
    setSelectedEvent(null);
  };

  const navigateMonth = (direction: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1));
  };

  const navigateWeek = (direction: number) => {
    setCurrentDate(new Date(currentDate.getTime() + direction * 7 * 24 * 60 * 60 * 1000));
  };

  const checkAvailability = (date: string) => {
    const dayEvents = events.filter(event => {
      const eventStart = event.start?.dateTime || event.start?.date;
      return eventStart && eventStart.split('T')[0] === date;
    });
    const timeSlots = [];

    // Generate time slots from 9 AM to 6 PM
    for (let hour = 9; hour <= 18; hour++) {
      const slotStart = `${hour.toString().padStart(2, '0')}:00`;
      const slotEnd = `${hour.toString().padStart(2, '0')}:30`;
      const slotStart30 = `${hour.toString().padStart(2, '0')}:30`;
      const slotEnd30 = `${(hour + 1).toString().padStart(2, '0')}:00`;

      // Check if slot overlaps with any event
      const isBusy1 = dayEvents.some(event => {
        const eventStart = event.start?.dateTime || event.start?.date;
        const eventEnd = event.end?.dateTime || event.end?.date;
        const eventStartTime = eventStart?.split('T')[1]?.slice(0, 5) || '';
        const eventEndTime = eventEnd?.split('T')[1]?.slice(0, 5) || '';
        // Slot is busy if it overlaps with the event
        return (slotStart < eventEndTime && slotEnd > eventStartTime);
      });
      const isBusy2 = dayEvents.some(event => {
        const eventStart = event.start?.dateTime || event.start?.date;
        const eventEnd = event.end?.dateTime || event.end?.date;
        const eventStartTime = eventStart?.split('T')[1]?.slice(0, 5) || '';
        const eventEndTime = eventEnd?.split('T')[1]?.slice(0, 5) || '';
        // Slot is busy if it overlaps with the event
        return (slotStart30 < eventEndTime && slotEnd30 > eventStartTime);
      });

      timeSlots.push({
        time: slotStart + ' - ' + slotEnd,
        available: !isBusy1,
        event: isBusy1 ? dayEvents.find(e => {
          const eventStart = e.start?.dateTime || e.start?.date;
          const eventEnd = e.end?.dateTime || e.end?.date;
          const eventStartTime = eventStart?.split('T')[1]?.slice(0, 5) || '';
          const eventEndTime = eventEnd?.split('T')[1]?.slice(0, 5) || '';
          return slotStart < eventEndTime && slotEnd > eventStartTime;
        }) : null
      });
      timeSlots.push({
        time: slotStart30 + ' - ' + slotEnd30,
        available: !isBusy2,
        event: isBusy2 ? dayEvents.find(e => {
          const eventStart = e.start?.dateTime || e.start?.date;
          const eventEnd = e.end?.dateTime || e.end?.date;
          const eventStartTime = eventStart?.split('T')[1]?.slice(0, 5) || '';
          const eventEndTime = eventEnd?.split('T')[1]?.slice(0, 5) || '';
          return slotStart30 < eventEndTime && slotEnd30 > eventStartTime;
        }) : null
      });
    }

    return timeSlots;
  };

  const weekDays = getWeekDays(currentDate);
  const monthDays = getDaysInMonth(currentDate);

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
      <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8 ${pageLoadAnimations.header}`}>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-3">
            <CalendarIcon className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
            Google Calendar
          </h1>
          <p className="text-muted-foreground">Manage your schedule and events</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2 hover:cursor-pointer" onClick={() => setIsAvailabilityOpen(true)}>
            <Search className="w-4 h-4" />
            Check Availability
          </Button>
          <Button className="iris-glow gap-2 hover:cursor-pointer" onClick={() => openCreate()}>
            <Plus className="w-4 h-4" />
            New Event
          </Button>
        </div>
      </div>

      {/* Calendar Controls */}
      <IrisCard className="mb-4 sm:mb-6" delay={1} hover={false} contentClassName="h-full" fullHeight={false}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button className=" hover:cursor-pointer" variant="outline" size="sm" onClick={() => viewMode === "week" ? navigateWeek(-1) : navigateMonth(-1)}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <h2 className="font-display text-xl font-bold">
              {months[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h2>
            <Button className=" hover:cursor-pointer" variant="outline" size="sm" onClick={() => viewMode === "week" ? navigateWeek(1) : navigateMonth(1)}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              className=" hover:cursor-pointer"
              variant={viewMode === "week" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("week")}
            >
              Week
            </Button>
            <Button
              className=" hover:cursor-pointer"
              variant={viewMode === "month" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("month")}
            >
              Month
            </Button>
          </div>
        </div>
      </IrisCard>

      {/* Week View */}
      {viewMode === "week" && (
        <IrisCard delay={2} hover={false} contentClassName="h-full" fullHeight={false}>
          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((day, i) => {
              const dayEvents = getEventsForDate(day);
              const isToday = day.toDateString() === new Date().toDateString();

              return (
                <div key={i} className="min-h-[300px]">
                  <div className={`text-center p-2 rounded-lg mb-2 ${isToday ? 'bg-primary text-primary-foreground' : 'bg-secondary/50'}`}>
                    <p className="text-xs uppercase">{daysOfWeek[i]}</p>
                    <p className="text-lg font-bold">{day.getDate()}</p>
                  </div>
                  <div className="space-y-1">
{dayEvents.map(event => {
  const startStr = event.start.dateTime || event.start.date;
  // Time formatting logic:
  const displayTime = startStr ? new Date(startStr).toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true // AM/PM ke liye
  }) : "";

  return (
    <div
      key={event.id}
      onClick={() => openEdit(event)}
      className={`p-2 rounded text-xs cursor-pointer hover:opacity-80 transition-opacity ${getColorClass(event.colorId || "default")} text-white`}
    >
      <p className="font-medium truncate">{event.summary}</p>
      {/* Ab displayTime use karein jo clean dikhega */}
      <p className="opacity-80">{displayTime}</p>
    </div>
  );
})}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full h-6 text-xs opacity-0 hover:opacity-100 hover:cursor-pointer"
                      onClick={() => openCreate(day)}
                    >
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </IrisCard>
      )}

      {/* Month View */}
      {viewMode === "month" && (
        <IrisCard delay={2} hover={false} contentClassName="h-full" fullHeight={false}>
          <div className="grid grid-cols-7 gap-1 mb-2">
            {daysOfWeek.map(day => (
              <div key={day} className="text-center text-xs sm:text-sm font-medium text-muted-foreground py-2">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {monthDays.map((day, i) => {
              if (!day) return <div key={i} className="h-24" />;

              const dayEvents = getEventsForDate(day);
              const isToday = day.toDateString() === new Date().toDateString();

              return (
                <div
                  key={i}
                  className={`h-24 p-1 rounded-lg border ${isToday ? 'border-primary bg-primary/5' : 'border-border/30'} hover:bg-secondary/30 cursor-pointer transition-colors`}
                  onClick={() => openCreate(day)}
                >
                  <p className={`text-xs sm:text-sm font-medium ${isToday ? 'text-primary' : ''}`}>
                    {day.getDate()}
                  </p>
                  <div className="space-y-0.5 mt-1">
                    {dayEvents.slice(0, 2).map(event => (
                      <div
                        key={event.id}
                        onClick={(e) => { e.stopPropagation(); openEdit(event); }}
                        className={`text-[10px] px-1 py-0.5 rounded truncate ${getColorClass(event.colorId || "default")} text-white`}
                      >
                        {event.summary}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <p className="text-[10px] text-muted-foreground">+{dayEvents.length - 2} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </IrisCard>
      )}

      {/* Upcoming Events Sidebar */}
      <div className="mt-6">
        <h3 className={`font-display text-lg font-bold mb-3 sm:mb-4 ${pageLoadAnimations.headerWithDelay(3)}`}>
          Upcoming Events
        </h3>
        <div className="space-y-2 sm:space-y-3">
          {events.slice(0, 5).map((event, i) => {
            const { className, style } = pageLoadAnimations.gridItem(i, 0.15, 0.05);

            // Safe date handling with optional chaining and fallback
            const startStr = event.start?.dateTime ?? event.start?.date;
            const endStr = event.end?.dateTime ?? event.end?.date;

            // Skip event if no valid start or end date
            if (!startStr || !endStr) return null;

            const startDate = new Date(startStr);
            const endDate = new Date(endStr);

            const startTime = startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const endTime = endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const date = startDate.toLocaleDateString();

            return (
              <IrisCard
                key={event.id}
                className={`cursor-pointer ${className}`}
                style={style}
                contentClassName="h-full"
                hover={false}
                fullHeight={false}
                onClick={() => openEdit(event)}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-12 rounded-full ${getColorClass(event.colorId || 'default')}`} />
                  <div className="flex-1">
                    <h4 className="font-semibold">{event.summary}</h4>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {startTime} - {endTime}
                      </span>
                      {event.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {event.location}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{date}</p>
                </div>
              </IrisCard>
            );
          })}

        </div>
      </div>


      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" />
              Create New Event
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Event Title</label>
              <Input
                placeholder="Enter event title..."
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Description</label>
              <Textarea
                placeholder="Event description..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">Date</label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="bg-secondary/50"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">Start Time</label>
                <Input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="bg-secondary/50"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">End Time</label>
                <Input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="bg-secondary/50"
                />
              </div>
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Location (optional)</label>
              <Input
                placeholder="Event location..."
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Attendees (comma separated)</label>
              <Input
                placeholder="John, Sarah, Mike..."
                value={formData.attendees}
                onChange={(e) => setFormData({ ...formData, attendees: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Color</label>
              <Select value={formData.color} onValueChange={(value) => setFormData({ ...formData, color: value })}>
                <SelectTrigger className="bg-secondary/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {eventColors.map(color => (
                    <SelectItem key={color.value} value={color.value}>
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${color.class}`} />
                        {color.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button className=" hover:cursor-pointer" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} className="iris-glow hover:cursor-pointer">Create Event</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Availability Check Dialog */}
      <Dialog open={isAvailabilityOpen} onOpenChange={(open) => {
        setIsAvailabilityOpen(open);
        if (!open) {
          setAvailabilityDate("");
          setAvailabilityMonth(new Date());
        }
      }}>
        <DialogContent className="bg-card border-border max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Search className="w-5 h-5 text-primary" />
              Check Availability
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Calendar Picker */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Button
                  className=" hover:cursor-pointer"
                  variant="outline"
                  size="sm"
                  onClick={() => setAvailabilityMonth(new Date(availabilityMonth.getFullYear(), availabilityMonth.getMonth() - 1, 1))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>

                <Select
                  value={availabilityMonth.getMonth().toString()}
                  onValueChange={(value) => setAvailabilityMonth(new Date(availabilityMonth.getFullYear(), parseInt(value), 1))}
                >
                  <SelectTrigger className="w-[130px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {months.map((month, index) => (
                      <SelectItem key={index} value={index.toString()}>
                        {month}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={availabilityMonth.getFullYear().toString()}
                  onValueChange={(value) => setAvailabilityMonth(new Date(parseInt(value), availabilityMonth.getMonth(), 1))}
                >
                  <SelectTrigger className="w-[100px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 2 + i).map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  className=" hover:cursor-pointer"
                  variant="outline"
                  size="sm"
                  onClick={() => setAvailabilityMonth(new Date(availabilityMonth.getFullYear(), availabilityMonth.getMonth() + 1, 1))}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>

              {/* Day Headers */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {daysOfWeek.map(day => (
                  <div key={day} className="text-center text-xs font-medium text-muted-foreground py-1">
                    {day.slice(0, 1)}
                  </div>
                ))}
              </div>

              {/* Calendar Days */}
              <div className="grid grid-cols-7 gap-1">
                {getDaysInMonth(availabilityMonth).map((day, i) => {
                  if (!day) return <div key={i} className="h-10" />;

                  const dateStr = day.toISOString().split('T')[0];
                  const isSelected = availabilityDate === dateStr;
                  const isToday = day.toDateString() === new Date().toDateString();
                  const hasEvents = getEventsForDate(day).length > 0;

                  return (
                    <button
                      key={i}
                      onClick={() => setAvailabilityDate(dateStr)}
                      className={`h-10 rounded-lg text-sm font-medium transition-all hover:cursor-pointer ${isSelected
                        ? 'bg-primary text-primary-foreground'
                        : isToday
                          ? 'bg-primary/20 text-primary border border-primary'
                          : 'hover:bg-secondary/50'
                        } ${hasEvents ? 'font-bold' : ''}`}
                    >
                      {day.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time Slots */}
            <div>
              {availabilityDate ? (
                <>
                  <h3 className="font-medium mb-3 text-sm">
                    Available Time Slots for {new Date(availabilityDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </h3>
                  <div className="max-h-[400px] overflow-y-auto space-y-1 pr-2">
                    {checkAvailability(availabilityDate).map((slot, index) => (
                      <div
                        key={index}
                        className={`p-2 rounded-lg text-sm ${slot.available
                          ? 'bg-iris-success/10 border border-iris-success/30 text-iris-success'
                          : 'bg-iris-error/10 border border-iris-error/30 text-iris-error'
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span>{slot.time}</span>
                          <span className="text-xs font-medium">
                            {slot.available ? 'Available' : 'Busy'}
                          </span>
                        </div>
                        {!slot.available && slot.event && (
                          <div className="text-xs mt-1 opacity-80">
                            {slot.event.summary}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <CalendarIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Select a date to check availability</p>
                  </div>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button className=" hover:cursor-pointer" variant="outline" onClick={() => {
              setIsAvailabilityOpen(false);
              setAvailabilityDate("");
              setAvailabilityMonth(new Date());
            }}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="w-5 h-5 text-primary" />
              Edit Event
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Event Title</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Description</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">Date</label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="bg-secondary/50"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">Start Time</label>
                <Input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="bg-secondary/50"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">End Time</label>
                <Input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="bg-secondary/50"
                />
              </div>
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Location (optional)</label>
              <Input
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Attendees (comma separated)</label>
              <Input
                value={formData.attendees}
                onChange={(e) => setFormData({ ...formData, attendees: e.target.value })}
                className="bg-secondary/50"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Color</label>
              <Select value={formData.color} onValueChange={(value) => setFormData({ ...formData, color: value })}>
                <SelectTrigger className="bg-secondary/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {eventColors.map(color => (
                    <SelectItem key={color.value} value={color.value}>
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${color.class}`} />
                        {color.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="!text-red-500 hover:!text-red-500 hover:bg-red-500/10 mr-auto hover:cursor-pointer"
              onClick={() => selectedEvent && handleDelete(selectedEvent.id)}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
            <Button className="hover:cursor-pointer" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdate} className="iris-glow gap-2 hover:cursor-pointer">
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
