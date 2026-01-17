"use client"

import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MessageSquare,
  Settings,
  Bell,
  User,
  Home,
  HardDrive,
  FileText,
  Sheet,
  CalendarDays,
  GitBranch,
  TrendingUp,
  Users,
  Activity,
  ChevronDown,
  Menu,
  CheckSquare,
  X,
  Mail,
  LogOut // Sign out icon ke liye
} from "lucide-react";

import { cn } from "../../lib/utils";
import { NavLink } from "../NavLink";
import { IrisLogo } from "./IrisLogo";
import { Avatar, AvatarFallback, AvatarImage } from "../../components/ui/avatar";
import { useSidebar } from "../../contexts/SidebarContext";
import { useAuth } from "../../contexts/AuthContext"; // Import Auth context
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu"; // Dropdown imports

const mainNavItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
  { icon: MessageSquare, label: "Chat", path: "/chat" },
];

const googleWorkspaceItems = [
  { icon: Mail, label: "Gmail", path: "/gmail" },
  { icon: HardDrive, label: "Drive", path: "/googledrive" },
  { icon: FileText, label: "Docs", path: "/googledocs" },
  { icon: Sheet, label: "Sheets", path: "/googlesheets" },
  { icon: CalendarDays, label: "Calendar", path: "/googlecalendar" },
  { icon: CheckSquare, label: "Tasks", path: "/tasks" },
];

const pipedriveItems = [
  { icon: GitBranch, label: "Pipelines", path: "/pipelines" },
  { icon: TrendingUp, label: "Deals", path: "/deals" },
  { icon: Users, label: "Contacts", path: "/contacts" },
  { icon: Activity, label: "Activities", path: "/activities" },
];

const utilityNavItems = [
  { icon: Bell, label: "Notifications", path: "/notifications" },
  { icon: Settings, label: "Settings", path: "/settings" },
];

interface NavGroupProps {
  title: string;
  items: typeof mainNavItems;
  isTextVisible: boolean;
  pathname: string;
  defaultOpen?: boolean;
  onItemClick?: () => void;
}


function NavGroup({ title, items, isTextVisible, pathname, defaultOpen = true, onItemClick }: NavGroupProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const hasActiveItem = items.some(item => pathname === item.path);

  return (
    <div className="mb-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={!isTextVisible}
        className={cn(
          "w-full flex items-center justify-between px-4 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground transition-all duration-500 overflow-hidden",
          !isTextVisible ? "h-0 opacity-0 p-0 mb-0" : "h-auto opacity-100 py-2"
        )}
      >
        <span className="whitespace-nowrap">{title}</span>
        <ChevronDown className={cn(
          "w-3 h-3 transition-transform duration-300",
          isOpen ? "rotate-0" : "-rotate-90"
        )} />
      </button>
      <div className={cn(
        "space-y-1 transition-all duration-500",
        !isTextVisible
          ? "max-h-none opacity-100"
          : isOpen
            ? "max-h-[1000px] opacity-100"
            : "max-h-0 opacity-0 overflow-hidden"
      )}>
        {items.map((item) => {
          const isActive = pathname === item.path;
          return (
            <NavLink
              key={item.path}
              href={item.path}
              onClick={onItemClick}
              className={cn(
                "flex items-center py-2.5 rounded-lg transition-all duration-200 group gap-3 px-4",
                "hover:bg-secondary/80",
                isActive && "bg-primary/10 border border-primary/30 iris-glow-sm"
              )}
            >
              <item.icon
                className={cn(
                  "w-5 h-5 flex-shrink-0 transition-all duration-200",
                  isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                  "group-hover:scale-110"
                )}
              />
              <span
                className={cn(
                  "text-sm font-medium whitespace-nowrap transition-all duration-500",
                  isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                  isTextVisible ? "opacity-100" : "opacity-0 w-0"
                )}
              >
                {item.label}
              </span>
              {isActive && isTextVisible && (
                <div className="ml-auto w-2 h-2 rounded-full bg-primary animate-pulse" />
              )}
            </NavLink>
          );
        })}
      </div>
    </div>
  );
}

export function Sidebar() {
  const { collapsed, setCollapsed } = useSidebar();
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isTextVisible = mobileMenuOpen || !collapsed;

  if (loading) return null;

  return (
    <>
      {/* Mobile Menu Button - Only visible on small screens */}
      <button
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className="fixed top-4 left-4 z-[60] md:hidden w-10 h-10 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center glass-panel hover:bg-primary/20 transition-all duration-300"
      >
        {mobileMenuOpen ? (
          <X className="w-5 h-5 text-primary" />
        ) : (
          <Menu className="w-5 h-5 text-primary" />
        )}
      </button>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "h-screen glass-panel border-r border-border/50 z-50 flex flex-col transition-all duration-500 ease-in-out",
          // Mobile: Fixed positioning
          "fixed left-0 top-0",
          // Desktop: Sticky positioning (part of flux layout)
          "md:sticky md:top-0",

          collapsed ? "w-20" : "w-20 md:w-64",
          // Mobile: slide in from left when menu is open
          "max-md:transform",
          mobileMenuOpen ? "max-md:translate-x-0 max-md:w-64" : "max-md:-translate-x-full"
        )}
        style={{
          transitionProperty: "width, transform",
          transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        {/* Logo */}
        <div className="p-6 flex items-center gap-3 border-b border-border/50 overflow-hidden">
          <IrisLogo size="sm" className="flex-shrink-0" />
          <span
            className={cn(
              "font-display text-xl font-bold text-gradient whitespace-nowrap transition-all duration-500",
              isTextVisible ? "opacity-100 w-auto translate-x-0" : "opacity-0 w-0 -translate-x-4"
            )}
          >
            IRIS
          </span>
        </div>

        {/* Navigation */}
        <nav className={cn(
          "flex-1 p-3 overflow-y-auto",
          // Modern Sleek Scrollbar Styling
          "[&::-webkit-scrollbar]:w-1.5",
          "[&::-webkit-scrollbar-track]:bg-transparent",
          "[&::-webkit-scrollbar-thumb]:rounded-full",
          "[&::-webkit-scrollbar-thumb]:bg-border",
          "hover:[&::-webkit-scrollbar-thumb]:bg-primary/30",
          "transition-all duration-300"
        )}>
          {/* Hamburger Menu Button */}
          <div className="mb-4">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className={cn(
                "flex items-center py-2.5 rounded-lg transition-all duration-200 group w-full gap-3 px-4",
                "hover:bg-secondary/80"
              )}
            >
              <Menu
                className={cn(
                  "w-5 h-5 flex-shrink-0 transition-all duration-200",
                  "text-muted-foreground group-hover:text-foreground",
                  "group-hover:scale-110"
                )}
              />
              <span
                className={cn(
                  "text-sm font-medium whitespace-nowrap text-muted-foreground group-hover:text-foreground transition-all duration-500",
                  isTextVisible ? "opacity-100" : "opacity-0 w-0"
                )}
              >
                Menu
              </span>
            </button>
          </div>

          {/* Divider */}
          <div className="h-px bg-border/50 mx-2 mb-4" />

          {/* Main Navigation */}
          <div className="space-y-1 mb-4">
            {mainNavItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <NavLink
                  key={item.path}
                  href={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center py-2.5 rounded-lg transition-all duration-200 group gap-3 px-4",
                    "hover:bg-secondary/80",
                    isActive && "bg-primary/10 border border-primary/30 iris-glow-sm"
                  )}
                >
                  <item.icon
                    className={cn(
                      "w-5 h-5 flex-shrink-0 transition-all duration-200",
                      isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                      "group-hover:scale-110"
                    )}
                  />
                  <span
                    className={cn(
                      "text-sm font-medium whitespace-nowrap transition-all duration-500",
                      isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                      isTextVisible ? "opacity-100" : "opacity-0 w-0"
                    )}
                  >
                    {item.label}
                  </span>
                  {isActive && isTextVisible && (
                    <div className="ml-auto w-2 h-2 rounded-full bg-primary animate-pulse" />
                  )}
                </NavLink>
              );
            })}
          </div>

          {/* Divider */}
          <div className="h-px bg-border/50 mx-2 mb-4" />

          {/* Google Workspace */}
          <NavGroup
            title="Google Workspace"
            items={googleWorkspaceItems}
            isTextVisible={isTextVisible}
            pathname={pathname}
            onItemClick={() => setMobileMenuOpen(false)}
          />

          {/* Divider */}
          <div className="h-px bg-border/50 mx-2 my-4" />

          {/* Pipedrive CRM */}
          <NavGroup
            title="Pipedrive CRM"
            items={pipedriveItems}
            isTextVisible={isTextVisible}
            pathname={pathname}
            onItemClick={() => setMobileMenuOpen(false)}
          />

          {/* Divider */}
          <div className="h-px bg-border/50 mx-2 my-4" />

          {/* Utility Navigation */}
          <div className="space-y-1">
            {utilityNavItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <NavLink
                  key={item.path}
                  href={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center py-2.5 rounded-lg transition-all duration-200 group gap-3 px-4",
                    "hover:bg-secondary/80",
                    isActive && "bg-primary/10 border border-primary/30 iris-glow-sm"
                  )}
                >
                  <item.icon
                    className={cn(
                      "w-5 h-5 flex-shrink-0 transition-all duration-200",
                      isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                      "group-hover:scale-110"
                    )}
                  />
                  <span
                    className={cn(
                      "text-sm font-medium whitespace-nowrap transition-all duration-500",
                      isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                      isTextVisible ? "opacity-100" : "opacity-0 w-0"
                    )}
                  >
                    {item.label}
                  </span>
                  {isActive && isTextVisible && (
                    <div className="ml-auto w-2 h-2 rounded-full bg-primary animate-pulse" />
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* User Profile */}
        <div className="p-4 border-t border-border/50 bg-secondary/10 mt-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-secondary/50 transition-all cursor-pointer group outline-none">
                <Avatar className="w-10 h-10 border border-primary/20 flex-shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                  <AvatarImage src={user?.picture} />
                  <AvatarFallback className="bg-primary/10 text-primary font-bold">
                    {user?.name ? user.name.charAt(0).toUpperCase() : <User size={18} />}
                  </AvatarFallback>
                </Avatar>

                <div className={cn(
                  "flex-1 min-w-0 transition-all duration-500 overflow-hidden text-left",
                  isTextVisible ? "opacity-100 w-auto" : "opacity-0 w-0"
                )}>
                  <p className="text-sm font-bold truncate leading-none mb-1">{user?.name || "Guest"}</p>
                  <p className="text-[10px] text-muted-foreground truncate uppercase tracking-tighter">{user?.email || "iris-user"}</p>
                </div>
              </div>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" side={collapsed ? "right" : "top"} className="w-56 glass-panel border-primary/20 p-2 ml-2">
              <DropdownMenuItem className="gap-2 cursor-pointer focus:bg-primary/10">
                <Settings className="h-4 w-4" />
                <span>Account Settings</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={logout} className="gap-2 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive">
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button
            onClick={logout}
            className={cn(
              "w-full mt-2 flex items-center gap-3 p-2.5 rounded-xl transition-all duration-200 group hover:cursor-pointer",
              "hover:bg-destructive/10 text-muted-foreground hover:text-destructive",
              !isTextVisible && "justify-center"
            )}
          >
            <LogOut className={cn(
              "w-5 h-5 flex-shrink-0 transition-all",
              "group-hover:scale-110"
            )} />

            <span className={cn(
              "text-sm font-medium whitespace-nowrap transition-all duration-500",
              isTextVisible ? "opacity-100 w-auto" : "opacity-0 w-0 hidden"
            )}>
              Sign Out
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}