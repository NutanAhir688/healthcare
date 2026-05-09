import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { dashboardService } from "@/services/healthService";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Users, Calendar, FileText, UserCheck, Loader2, Clock, TrendingUp, Bell, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export default function DoctorDashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getDoctorSummary()
      .then(setData)
      .catch(err => toast.error("Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            {greeting()}, Dr. {currentUser?.name?.replace("Dr. ", "")?.split(" ")[0]} 👨‍⚕️
          </h1>
          <p className="text-muted-foreground">Here's your practice overview for today</p>
        </div>

        {/* Key stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Patients", value: data?.totalPatients ?? 0, icon: Users, color: "text-primary bg-primary/10", action: () => navigate("/doctor/patients") },
            { label: "Pending Requests", value: data?.pendingRequests ?? 0, icon: Bell, color: "text-yellow-500 bg-yellow-500/10", action: () => navigate("/doctor/requests") },
            { label: "Upcoming Appts", value: data?.upcomingAppointments?.length ?? 0, icon: Calendar, color: "text-blue-500 bg-blue-500/10", action: () => navigate("/appointments") },
            { label: "Shared Reports", value: data?.sharedReports?.length ?? 0, icon: FileText, color: "text-purple-500 bg-purple-500/10", action: () => navigate("/medical-reports") },
          ].map(s => (
            <button key={s.label} onClick={s.action} className="rounded-xl border border-border bg-card p-5 flex items-center gap-4 shadow-card hover:shadow-lg transition-shadow text-left group">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${s.color}`}><s.icon className="h-6 w-6" /></div>
              <div className="flex-1">
                <p className="text-2xl font-bold text-foreground">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>

        {/* Pending requests */}
        {(data?.pendingRequests ?? 0) > 0 && (
          <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/5 p-5">
            <div className="flex items-center justify-between mb-1">
              <p className="font-semibold text-yellow-700">⏳ {data.pendingRequests} patient request{data.pendingRequests > 1 ? "s" : ""} awaiting your response</p>
              <Button size="sm" variant="outline" onClick={() => navigate("/doctor/requests")} className="border-yellow-500/30 text-yellow-700 hover:bg-yellow-500/10">
                Review <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Upcoming appointments */}
        {(data?.upcomingAppointments?.length ?? 0) > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg text-card-foreground flex items-center gap-2"><Calendar className="h-5 w-5 text-primary" /> Upcoming Appointments</h2>
              <button onClick={() => navigate("/appointments")} className="text-sm text-primary hover:underline flex items-center gap-1">View all <ArrowRight className="h-3.5 w-3.5" /></button>
            </div>
            <div className="space-y-3">
              {data.upcomingAppointments.map((a: any) => (
                <div key={a.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-lg">
                      {a.patient_avatar ? <img src={`http://localhost:3001${a.patient_avatar}`} alt="" className="h-10 w-10 rounded-full object-cover" /> : "👤"}
                    </div>
                    <div>
                      <p className="font-medium text-card-foreground">{a.patient_name}</p>
                      <p className="text-sm text-muted-foreground capitalize">{a.type}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{new Date(a.date).toLocaleDateString("en", { month: "short", day: "numeric" })}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 justify-end"><Clock className="h-3 w-3" />{a.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent patients */}
        {(data?.recentPatients?.length ?? 0) > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg text-card-foreground flex items-center gap-2"><UserCheck className="h-5 w-5 text-primary" /> Recent Patients</h2>
              <button onClick={() => navigate("/doctor/patients")} className="text-sm text-primary hover:underline flex items-center gap-1">View all <ArrowRight className="h-3.5 w-3.5" /></button>
            </div>
            <div className="space-y-3">
              {data.recentPatients.map((p: any) => {
                const bmi = p.weight && p.height ? Math.round(p.weight / Math.pow(p.height / 100, 2) * 10) / 10 : null;
                return (
                  <div key={p.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/20 border border-border hover:bg-muted/40 cursor-pointer transition-colors" onClick={() => navigate("/doctor/patients")}>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-base">
                        {p.avatar ? <img src={`http://localhost:3001${p.avatar}`} alt="" className="h-10 w-10 rounded-full object-cover" /> : "👤"}
                      </div>
                      <div>
                        <p className="font-medium text-card-foreground">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      {bmi && <p className="text-sm font-medium">BMI: {bmi}</p>}
                      {p.weight && <p className="text-xs text-muted-foreground">{p.weight}kg • {p.height}cm</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick actions */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
          <h2 className="font-semibold text-lg text-card-foreground mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { icon: "👥", label: "View Patients", action: () => navigate("/doctor/patients") },
              { icon: "📋", label: "Patient Requests", action: () => navigate("/doctor/requests") },
              { icon: "📅", label: "Appointments", action: () => navigate("/appointments") },
              { icon: "📄", label: "Shared Reports", action: () => navigate("/medical-reports") },
            ].map((a, i) => (
              <button key={i} onClick={a.action} className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-muted/50 hover:shadow-card transition-all active:scale-95">
                <span className="text-2xl">{a.icon}</span>
                <span className="text-xs font-medium text-card-foreground text-center">{a.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
