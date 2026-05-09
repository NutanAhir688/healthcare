import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { adminService } from "@/services/healthService";
import { Loader2, RefreshCw, Activity, Users, BarChart2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function AdminSystemPage() {
  const [data, setData] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [s, sys] = await Promise.all([adminService.getStats(), adminService.getSystemStats()]);
      setStats(s); setData(sys);
    } catch { toast.error("Failed to load system stats"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">System Analytics</h1>
            <p className="text-muted-foreground">Platform-wide usage statistics</p>
          </div>
          <Button variant="outline" onClick={load} className="gap-2"><RefreshCw className="h-4 w-4" /> Refresh</Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Users", value: stats?.totalUsers, color: "text-primary" },
            { label: "Doctors", value: stats?.totalDoctors, color: "text-emerald-500" },
            { label: "Active", value: stats?.activeUsers, color: "text-blue-500" },
            { label: "Connections", value: stats?.totalConnections, color: "text-purple-500" },
            { label: "Appointments", value: stats?.totalAppointments, color: "text-orange-500" },
            { label: "Reports", value: stats?.totalReports, color: "text-rose-500" },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-4 text-center shadow-card">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value ?? 0}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Activity breakdown */}
        {data?.activityByType?.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-semibold text-lg text-card-foreground mb-4 flex items-center gap-2"><Activity className="h-5 w-5 text-primary" /> Activity Type Distribution</h2>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.activityByType} layout="vertical" margin={{ left: 70, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis type="category" dataKey="type" stroke="hsl(var(--muted-foreground))" fontSize={11} width={70} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} formatter={(v: any) => [`${v} sessions`, "Count"]} />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} name="Sessions" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Top Doctors */}
        {data?.topDoctors?.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-semibold text-lg text-card-foreground mb-4 flex items-center gap-2"><Users className="h-5 w-5 text-emerald-500" /> Top Performing Doctors</h2>
            <div className="space-y-3">
              {data.topDoctors.map((d: any, i: number) => (
                <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-muted/20 border border-border">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm ${i === 0 ? "bg-yellow-400 text-yellow-900" : i === 1 ? "bg-gray-300 text-gray-700" : i === 2 ? "bg-amber-600 text-white" : "bg-muted text-muted-foreground"}`}>
                    #{i + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-card-foreground">{d.name}</p>
                    <p className="text-sm text-muted-foreground">{d.specialization}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{d.total_patients} patients</p>
                    <p className="text-xs text-yellow-500">⭐ {d.rating?.toFixed(1) || "N/A"}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent registrations */}
        {data?.recentUsers?.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-semibold text-lg text-card-foreground mb-4 flex items-center gap-2"><BarChart2 className="h-5 w-5 text-purple-500" /> Recent Registrations</h2>
            <div className="divide-y divide-border">
              {data.recentUsers.map((u: any) => (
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
      </div>
    </DashboardLayout>
  );
}
