import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { adminService } from "@/services/healthService";
import { useNavigate } from "react-router-dom";
import { Users, UserCheck, Activity, BarChart2, ArrowRight, Shield, Loader2, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [sysStats, setSysStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([adminService.getStats(), adminService.getSystemStats()])
      .then(([s, sys]) => { setStats(s); setSysStats(sys); })
      .catch(() => toast.error("Failed to load admin stats"))
      .finally(() => setLoading(false));
  }, []);

  const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  const StatCard = ({ title, value, icon, color, onClick, badge }: any) => (
    <button onClick={onClick} className="rounded-xl border border-border bg-card p-5 flex items-center gap-4 shadow-card hover:shadow-lg transition-all text-left w-full group">
      <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${color}`}>{icon}</div>
      <div className="flex-1">
        <p className="text-2xl font-bold text-foreground">{value}</p>
        <p className="text-xs text-muted-foreground">{title}</p>
      </div>
      {badge !== undefined && badge > 0 && (
        <span className="px-2 py-0.5 rounded-full bg-destructive text-white text-xs font-bold">{badge}</span>
      )}
      <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" /> Admin Dashboard
          </h1>
          <p className="text-muted-foreground">System-wide overview and management</p>
        </div>

        {/* Alerts */}
        {(stats?.pendingDoctors ?? 0) > 0 && (
          <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/5 p-4 flex items-center justify-between">
            <p className="text-yellow-700 font-medium">⚠️ {stats.pendingDoctors} doctor{stats.pendingDoctors > 1 ? "s" : ""} awaiting approval</p>
            <button onClick={() => navigate("/admin/doctors")} className="text-sm text-yellow-700 hover:underline flex items-center gap-1">Review <ArrowRight className="h-3.5 w-3.5" /></button>
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Users" value={stats?.totalUsers ?? 0} icon={<Users className="h-6 w-6" />} color="text-primary bg-primary/10" onClick={() => navigate("/admin/users")} />
          <StatCard title="Total Doctors" value={stats?.totalDoctors ?? 0} icon={<UserCheck className="h-6 w-6" />} color="text-emerald-500 bg-emerald-500/10" onClick={() => navigate("/admin/doctors")} badge={stats?.pendingDoctors} />
          <StatCard title="Appointments" value={stats?.totalAppointments ?? 0} icon={<Activity className="h-6 w-6" />} color="text-blue-500 bg-blue-500/10" onClick={() => navigate("/admin/system")} />
          <StatCard title="Medical Reports" value={stats?.totalReports ?? 0} icon={<BarChart2 className="h-6 w-6" />} color="text-purple-500 bg-purple-500/10" onClick={() => navigate("/admin/system")} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-border bg-card p-5 shadow-card text-center">
            <p className="text-3xl font-bold text-primary">{stats?.totalConnections ?? 0}</p>
            <p className="text-sm text-muted-foreground mt-1">Doctor-Patient Connections</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-card text-center">
            <p className="text-3xl font-bold text-emerald-500">{stats?.newUsersToday ?? 0}</p>
            <p className="text-sm text-muted-foreground mt-1">New Users Today</p>
          </div>
        </div>

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Activity by type */}
          {sysStats?.activityByType?.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
              <h2 className="font-semibold text-lg text-card-foreground mb-4">Activities Breakdown</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={sysStats.activityByType.slice(0, 8)} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis type="category" dataKey="type" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top doctors */}
          {sysStats?.topDoctors?.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
              <h2 className="font-semibold text-lg text-card-foreground mb-4">Top Doctors</h2>
              <div className="space-y-3">
                {sysStats.topDoctors.map((d: any, i: number) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-muted/20">
                    <span className="text-lg font-bold text-muted-foreground w-6">#{i + 1}</span>
                    <div className="flex-1">
                      <p className="font-medium text-card-foreground">{d.name}</p>
                      <p className="text-xs text-muted-foreground">{d.specialization}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-primary">{d.total_patients}</p>
                      <p className="text-xs text-muted-foreground">patients</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-yellow-500">⭐ {d.rating?.toFixed(1)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recent users */}
        {sysStats?.recentUsers?.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg text-card-foreground">Recent Registrations</h2>
              <button onClick={() => navigate("/admin/users")} className="text-sm text-primary hover:underline flex items-center gap-1">View All <ArrowRight className="h-3.5 w-3.5" /></button>
            </div>
            <div className="divide-y divide-border">
              {sysStats.recentUsers.map((u: any) => (
                <div key={u.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium text-card-foreground">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${u.role === "doctor" ? "bg-emerald-500/10 text-emerald-600" : u.role === "admin" ? "bg-purple-500/10 text-purple-600" : "bg-primary/10 text-primary"}`}>{u.role}</span>
                    <span className="text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick nav */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: "👥", label: "Manage Users", path: "/admin/users" },
            { icon: "🩺", label: "Manage Doctors", path: "/admin/doctors" },
            { icon: "⚙️", label: "Feature Toggles", path: "/admin/features" },
            { icon: "📊", label: "System Stats", path: "/admin/system" },
          ].map(a => (
            <button key={a.path} onClick={() => navigate(a.path)}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border bg-card hover:bg-muted/50 hover:shadow-card transition-all active:scale-95">
              <span className="text-2xl">{a.icon}</span>
              <span className="text-xs font-medium text-card-foreground text-center">{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
