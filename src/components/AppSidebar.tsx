import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard, Activity, Utensils, Moon, Heart, Target,
  FileText, Search, Users, UserCog, Settings, LogOut, Menu, X,
  Stethoscope, Shield, ToggleLeft, BookOpen, BarChart3, Bell,
  ChevronDown, Brain, Calendar, FolderOpen, Watch
} from "lucide-react";
import { useState } from "react";

const userLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/activity", label: "Activity & Steps", icon: Activity },
  { to: "/nutrition", label: "Nutrition", icon: Utensils },
  { to: "/sleep", label: "Sleep", icon: Moon },
  { to: "/vitals", label: "Vitals & BMI", icon: Heart },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/reports", label: "Reports", icon: FileText },
  { to: "/medical-reports", label: "Medical Reports", icon: FolderOpen },
  { to: "/ai-suggestions", label: "AI Suggestions", icon: Brain },
];

const userDoctorLinks = [
  { to: "/doctor/search", label: "Find Doctors", icon: Search },
  { to: "/doctor/connections", label: "My Doctors & Chat", icon: Stethoscope },
  { to: "/appointments", label: "Appointments", icon: Calendar },
];

const doctorLinks = [
  { to: "/doctor/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/doctor/requests", label: "Requests", icon: Bell },
  { to: "/doctor/patients", label: "My Patients", icon: Users },
];

const adminLinks = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/doctors", label: "Doctors", icon: UserCog },
  { to: "/admin/features", label: "Features", icon: ToggleLeft },
  { to: "/admin/content", label: "Content", icon: BookOpen },
  { to: "/admin/system", label: "System", icon: BarChart3 },
];

export function AppSidebar() {
  const { role, userName, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [doctorMenuOpen, setDoctorMenuOpen] = useState(true);

  const links = role === "admin" ? adminLinks : role === "doctor" ? doctorLinks : userLinks;
  const roleLabel = role === "admin" ? "Administrator" : role === "doctor" ? "Doctor" : "Patient";
  const roleIcon = role === "admin" ? Shield : role === "doctor" ? Stethoscope : Heart;
  const RoleIcon = roleIcon;

  return (
    <aside className={cn(
      "sticky top-0 h-screen flex flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 z-30",
      collapsed ? "w-16" : "w-64"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg gradient-primary flex items-center justify-center">
              <Heart className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-sidebar-foreground text-lg">HealthTrack</span>
          </div>
        )}
        <button onClick={() => setCollapsed(!collapsed)} className="p-1.5 rounded-md hover:bg-sidebar-accent text-sidebar-foreground">
          {collapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
        </button>
      </div>

      {/* Role badge */}
      {!collapsed && (
        <div className="mx-3 mt-3 flex items-center gap-2 rounded-lg bg-sidebar-accent px-3 py-2">
          <RoleIcon className="h-4 w-4 text-sidebar-primary" />
          <div>
            <p className="text-xs font-semibold text-sidebar-foreground">{userName}</p>
            <p className="text-xs text-sidebar-foreground/60">{roleLabel}</p>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {!collapsed && <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3 mb-2">Main</p>}
        {links.map(link => {
          const active = location.pathname === link.to;
          return (
            <Link
              key={link.to} to={link.to}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                collapsed && "justify-center px-0"
              )}
              title={collapsed ? link.label : undefined}
            >
              <link.icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{link.label}</span>}
            </Link>
          );
        })}

        {/* Doctor section for users */}
        {role === "user" && (
          <>
            {!collapsed && (
              <button
                onClick={() => setDoctorMenuOpen(!doctorMenuOpen)}
                className="w-full flex items-center justify-between text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3 mt-4 mb-2"
              >
                Doctors & Care
                <ChevronDown className={cn("h-3 w-3 transition-transform", doctorMenuOpen && "rotate-180")} />
              </button>
            )}
            {(doctorMenuOpen || collapsed) && userDoctorLinks.map(link => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to} to={link.to}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                    collapsed && "justify-center px-0"
                  )}
                  title={collapsed ? link.label : undefined}
                >
                  <link.icon className="h-5 w-5 shrink-0" />
                  {!collapsed && <span>{link.label}</span>}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border space-y-1">
        <Link
          to="/settings"
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors",
            collapsed && "justify-center px-0"
          )}
        >
          <Settings className="h-5 w-5" />
          {!collapsed && <span>Settings</span>}
        </Link>
        <button
          onClick={logout}
          className={cn(
            "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-destructive/80 hover:bg-destructive/10 hover:text-destructive transition-colors",
            collapsed && "justify-center px-0"
          )}
        >
          <LogOut className="h-5 w-5" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
