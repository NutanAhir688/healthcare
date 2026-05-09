import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { dashboardService, activityService, waterService } from "@/services/healthService";
import { Activity, Utensils, Moon, Heart, Droplets, Footprints, Flame, Scale, TrendingUp, TrendingDown, Calendar, Bell } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { toast } from "sonner";

interface Summary { user: any; today: any; weekly: any; goals: any[]; upcomingAppointments: any[]; unreadNotifications: number }

export default function UserDashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getSummary()
      .then(setData)
      .catch(() => toast.error("Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  const quickAction = async (action: string) => {
    switch (action) {
      case "workout": navigate("/activity"); break;
      case "meal": navigate("/nutrition"); break;
      case "water":
        try {
          await waterService.add(250);
          toast.success("Added 250ml water! 💧");
          dashboardService.getSummary().then(setData);
        } catch { toast.error("Failed to log water"); }
        break;
      case "sleep": navigate("/sleep"); break;
      case "vitals": navigate("/vitals"); break;
    }
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const StatCard = ({ title, value, subtitle, icon, trend, color }: any) => (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${color}`}>{icon}</div>
        {trend && (
          <span className={`flex items-center text-xs font-medium ${trend.positive ? "text-emerald-500" : "text-destructive"}`}>
            {trend.positive ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
            {trend.value}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{title}</p>
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
    </div>
  );

  if (loading) return (
    <DashboardLayout>
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    </DashboardLayout>
  );

  const t = data?.today;
  const bmiCategory = (bmi: number) => bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">
              {greeting()}, {data?.user?.name?.split(" ")[0] || currentUser?.name?.split(" ")[0]} 👋
            </h1>
            <p className="text-muted-foreground">Here's your health summary for today</p>
          </div>
          {(data?.unreadNotifications || 0) > 0 && (
            <button onClick={() => navigate("/settings")} className="relative p-2 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors">
              <Bell className="h-5 w-5 text-muted-foreground" />
              <span className="absolute -top-1 -right-1 h-5 w-5 bg-destructive rounded-full text-white text-[10px] flex items-center justify-center font-bold">
                {data?.unreadNotifications}
              </span>
            </button>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Steps Today" value={t?.steps?.toLocaleString() || "0"} subtitle="Goal: 10,000" icon={<Footprints className="h-5 w-5" />} color="bg-primary/10 text-primary" />
          <StatCard title="Calories In" value={`${Math.round(t?.calories_in || 0)} kcal`} subtitle={`Burned: ${Math.round(t?.calories_out || 0)} kcal`} icon={<Flame className="h-5 w-5" />} color="bg-orange-500/10 text-orange-500" />
          <StatCard title="Sleep" value={`${t?.sleep_hours || 0}h`} subtitle={`Quality: ${["", "Poor", "Fair", "Good", "Very Good", "Excellent"][t?.sleep_quality || 0] || "N/A"}`} icon={<Moon className="h-5 w-5" />} color="bg-purple-500/10 text-purple-500" />
          <StatCard title="BMI" value={t?.bmi || "—"} subtitle={t?.bmi ? bmiCategory(t.bmi) : "Log weight to calculate"} icon={<Scale className="h-5 w-5" />} color="bg-emerald-500/10 text-emerald-500" />
        </div>

        {/* Vitals row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Blood Pressure", value: t?.blood_pressure || "—", unit: "mmHg", icon: "❤️" },
            { label: "Heart Rate", value: t?.heart_rate || "—", unit: "bpm", icon: "💓" },
            { label: "SpO₂", value: t?.spo2 || "—", unit: "%", icon: "🫁" },
            { label: "Water Intake", value: `${Math.round((t?.water_ml || 0) / 250)}`, unit: "glasses", icon: "💧" },
          ].map(v => (
            <div key={v.label} className="rounded-xl border border-border bg-card p-4 text-center">
              <div className="text-2xl mb-1">{v.icon}</div>
              <p className="text-xl font-bold text-foreground">{v.value}<span className="text-xs font-normal text-muted-foreground ml-1">{v.unit}</span></p>
              <p className="text-xs text-muted-foreground">{v.label}</p>
            </div>
          ))}
        </div>

        {/* Apple Watch Stats */}
        {t?.steps > 0 && (
          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">📱 Activity Ring</h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: "Steps", value: t?.steps?.toLocaleString(), icon: "👣" },
                { label: "Distance", value: `${t?.distance_km?.toFixed(1) || 0} km`, icon: "🗺️" },
                { label: "Flights", value: `${t?.flights_climbed || 0}`, icon: "🏔️" },
                { label: "Standing", value: `${t?.standing_hours || 0}h`, icon: "🧍" },
                { label: "Exercise", value: `${t?.exercise_minutes || 0} min`, icon: "🏃" },
              ].map(s => (
                <div key={s.label} className="text-center p-3 rounded-xl bg-muted/30">
                  <div className="text-2xl">{s.icon}</div>
                  <p className="font-bold text-foreground text-sm mt-1">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Goals Progress */}
        {(data?.goals?.length || 0) > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Daily Goals</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {data!.goals.map((g: any) => (
                <div key={g.id} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-card-foreground font-medium">{g.title}</span>
                    <span className="text-muted-foreground">{g.progress}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${Math.min(100, g.progress)}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground">{g.current_value} / {g.target_value} {g.unit}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Weekly Steps</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data?.weekly?.steps || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tickFormatter={d => new Date(d).toLocaleDateString("en", { weekday: "short" })} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} labelFormatter={d => new Date(d).toLocaleDateString()} />
                <Bar dataKey="steps" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Sleep (Last 7 Days)</h2>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={data?.weekly?.sleep || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tickFormatter={d => new Date(d).toLocaleDateString("en", { weekday: "short" })} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis domain={[0, 12]} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} formatter={(v: any) => [`${v}h`, "Sleep"]} />
                <Area type="monotone" dataKey="duration_hours" stroke="hsl(var(--chart-4))" fill="hsl(var(--chart-4) / 0.15)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Upcoming Appointments */}
        {(data?.upcomingAppointments?.length || 0) > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" /> Upcoming Appointments
            </h2>
            <div className="space-y-3">
              {data!.upcomingAppointments.map((a: any) => (
                <div key={a.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border">
                  <div>
                    <p className="font-medium text-card-foreground">{a.doctor_name}</p>
                    <p className="text-sm text-muted-foreground">{a.specialization} • {a.type}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-foreground">{new Date(a.date).toLocaleDateString("en", { month: "short", day: "numeric" })}</p>
                    <p className="text-xs text-muted-foreground">{a.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
          <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { icon: Activity, label: "Log Workout", color: "bg-primary/10 text-primary", action: "workout" },
              { icon: Utensils, label: "Log Meal", color: "bg-orange-500/10 text-orange-500", action: "meal" },
              { icon: Droplets, label: "+250ml Water", color: "bg-blue-500/10 text-blue-500", action: "water" },
              { icon: Moon, label: "Log Sleep", color: "bg-purple-500/10 text-purple-500", action: "sleep" },
              { icon: Heart, label: "Log Vitals", color: "bg-rose-500/10 text-rose-500", action: "vitals" },
            ].map((a, i) => (
              <button key={i} onClick={() => quickAction(a.action)} className="flex flex-col items-center gap-2 rounded-xl border border-border p-4 hover:bg-muted/50 hover:shadow-card transition-all active:scale-95">
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${a.color}`}>
                  <a.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-card-foreground text-center">{a.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
