import { DashboardLayout } from "@/components/DashboardLayout";
import { useNavigate } from "react-router-dom";
import { BookOpen, Users, UserCog, ToggleLeft, BarChart3, ArrowRight } from "lucide-react";

export default function AdminContentPage() {
  const navigate = useNavigate();

  const sections = [
    { icon: Users, title: "User Management", desc: "View, activate/deactivate and manage all platform users", path: "/admin/users", color: "text-primary bg-primary/10" },
    { icon: UserCog, title: "Doctor Approvals", desc: "Review and approve doctor registrations before they go live", path: "/admin/doctors", color: "text-emerald-500 bg-emerald-500/10" },
    { icon: ToggleLeft, title: "Feature Toggles", desc: "Enable or disable platform features in real-time globally", path: "/admin/features", color: "text-orange-500 bg-orange-500/10" },
    { icon: BarChart3, title: "System Analytics", desc: "Platform-wide usage statistics and performance insights", path: "/admin/system", color: "text-purple-500 bg-purple-500/10" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" /> Content Management
          </h1>
          <p className="text-muted-foreground">Manage platform content, users, and system configuration</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {sections.map(s => (
            <button key={s.path} onClick={() => navigate(s.path)}
              className="rounded-2xl border border-border bg-card p-6 shadow-card hover:shadow-lg transition-all text-left group">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center mb-4 ${s.color}`}>
                <s.icon className="h-6 w-6" />
              </div>
              <h3 className="font-semibold text-card-foreground text-lg mb-1">{s.title}</h3>
              <p className="text-sm text-muted-foreground mb-4">{s.desc}</p>
              <div className="flex items-center gap-1 text-primary text-sm font-medium group-hover:gap-2 transition-all">
                Go to {s.title} <ArrowRight className="h-4 w-4" />
              </div>
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
          <h3 className="font-semibold text-primary mb-2">🛡️ Admin Responsibilities</h3>
          <ul className="text-sm text-muted-foreground space-y-1.5">
            <li>• Approve new doctor registrations before they can accept patients</li>
            <li>• Monitor for suspicious user activity or policy violations</li>
            <li>• Use feature toggles to roll out features gradually or disable broken ones</li>
            <li>• Review platform analytics weekly to track growth</li>
          </ul>
        </div>
      </div>
    </DashboardLayout>
  );
}
