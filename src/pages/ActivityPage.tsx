import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { activityService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Loader2, Flame, Clock, Dumbbell, Filter } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const ACTIVITY_TYPES = ["running","walking","cycling","swimming","yoga","gym","hiit","pilates","dancing","basketball","football","badminton","tennis","hiking","rowing","strength training","stretching","other"];
const INTENSITIES = ["light","moderate","high","extreme"];

const MET: Record<string, number> = { running:9.8, walking:3.8, cycling:7.5, swimming:7.0, yoga:3.0, gym:5.5, hiit:10.0, pilates:3.5, dancing:5.0, basketball:6.5, football:8.0, badminton:5.5, tennis:7.3, hiking:6.0, rowing:7.0, "strength training":5.0, stretching:2.5, other:4.5 };

export default function ActivityPage() {
  const [activities, setActivities] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ type: "running", duration_minutes: "", distance_km: "", intensity: "moderate", notes: "", date: new Date().toISOString().split("T")[0] });

  const load = async () => {
    try {
      const [acts, s] = await Promise.all([activityService.list(), activityService.stats()]);
      setActivities(acts);
      setStats(s);
    } catch { toast.error("Failed to load activities"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  // Preview calorie estimate before saving
  const previewCal = form.duration_minutes
    ? Math.round((MET[form.type] || 4.5) * 70 * (Number(form.duration_minutes) / 60))
    : 0;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await activityService.create({ ...form, duration_minutes: Number(form.duration_minutes), distance_km: form.distance_km ? Number(form.distance_km) : undefined });
      toast.success("Activity logged! 🏃");
      setShowForm(false);
      setForm({ type: "running", duration_minutes: "", distance_km: "", intensity: "moderate", notes: "", date: new Date().toISOString().split("T")[0] });
      load();
    } catch { toast.error("Failed to log activity"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await activityService.remove(id);
      toast.success("Deleted");
      load();
    } catch { toast.error("Failed to delete"); }
  };

  const weeklyChart = () => {
    const days: Record<string, number> = {};
    activities.forEach(a => {
      const d = a.date.split("T")[0];
      days[d] = (days[d] || 0) + a.calories_burned;
    });
    return Object.entries(days).slice(-7).map(([date, calories]) => ({ date, calories: Math.round(calories) }));
  };

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Activity Tracker</h1>
            <p className="text-muted-foreground">Log workouts — calories auto-calculated using MET values</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="gap-2">
            <Plus className="h-4 w-4" /> Log Activity
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { icon: Dumbbell, label: "Total Sessions", value: stats?.total_sessions || 0, color: "text-primary bg-primary/10" },
            { icon: Clock, label: "Total Minutes", value: `${Math.round(stats?.total_minutes || 0)} min`, color: "text-blue-500 bg-blue-500/10" },
            { icon: Flame, label: "Calories Burned", value: `${Math.round(stats?.total_calories || 0)} kcal`, color: "text-orange-500 bg-orange-500/10" },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5 flex items-center gap-4 shadow-card">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${s.color}`}><s.icon className="h-6 w-6" /></div>
              <div><p className="text-xl font-bold text-foreground">{s.value}</p><p className="text-xs text-muted-foreground">{s.label}</p></div>
            </div>
          ))}
        </div>

        {/* Add Form */}
        {showForm && (
          <form onSubmit={handleAdd} className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
            <h2 className="font-semibold text-lg text-card-foreground">Log New Activity</h2>

            {/* Calorie preview */}
            {previewCal > 0 && (
              <div className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-600 text-sm font-medium flex items-center gap-2">
                <Flame className="h-4 w-4" /> Estimated calories burned: ~{previewCal} kcal
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Activity Type</Label>
                <select value={form.type} onChange={set("type")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm capitalize">
                  {ACTIVITY_TYPES.map(t => <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Duration (minutes) *</Label>
                <Input type="number" value={form.duration_minutes} onChange={set("duration_minutes")} placeholder="30" min="1" max="600" required />
              </div>
              <div className="space-y-1.5">
                <Label>Distance (km)</Label>
                <Input type="number" value={form.distance_km} onChange={set("distance_km")} placeholder="Optional" step="0.1" />
              </div>
              <div className="space-y-1.5">
                <Label>Intensity</Label>
                <select value={form.intensity} onChange={set("intensity")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm capitalize">
                  {INTENSITIES.map(i => <option key={i} value={i} className="capitalize">{i.charAt(0).toUpperCase() + i.slice(1)}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Date *</Label>
                <Input type="date" value={form.date} onChange={set("date")} required />
              </div>
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Input value={form.notes} onChange={set("notes")} placeholder="Optional notes" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Save Activity
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        )}

        {/* Weekly Chart */}
        {weeklyChart().length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-semibold text-lg text-card-foreground mb-4">Calories Burned (Recent Activity)</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={weeklyChart()}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tickFormatter={d => new Date(d).toLocaleDateString("en", { weekday: "short" })} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} formatter={(v: any) => [`${v} kcal`, "Calories"]} />
                <Bar dataKey="calories" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Activity List */}
        <div className="rounded-2xl border border-border bg-card shadow-card">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold text-lg text-card-foreground">Activity History</h2>
          </div>
          {activities.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Dumbbell className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No activities yet. Log your first workout!</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {activities.map(a => (
                <div key={a.id} className="flex items-center justify-between p-5 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Dumbbell className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-card-foreground capitalize">{a.type}</p>
                      <p className="text-sm text-muted-foreground">
                        {a.duration_minutes} min • {a.intensity}
                        {a.distance_km ? ` • ${a.distance_km} km` : ""}
                        {" • "}{new Date(a.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-semibold text-orange-500">{Math.round(a.calories_burned)} kcal</p>
                      <p className="text-xs text-muted-foreground">calories burned</p>
                    </div>
                    <button onClick={() => handleDelete(a.id)} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
