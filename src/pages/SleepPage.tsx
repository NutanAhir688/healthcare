import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { sleepService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Loader2, Moon, Star } from "lucide-react";
import { toast } from "sonner";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from "recharts";

const QUALITY_LABELS = ["", "Very Poor", "Poor", "Fair", "Good", "Excellent"];
const QUALITY_COLORS = ["", "#ef4444", "#f97316", "#eab308", "#22c55e", "#6366f1"];

export default function SleepPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const today = new Date().toISOString().split("T")[0];
  const [form, setForm] = useState({
    bedtime: new Date(Date.now() - 86400000).toISOString().split("T")[0] + "T22:00",
    wake_time: today + "T06:30",
    quality_score: "", deep_sleep_hours: "", rem_sleep_hours: "",
    interruptions: "0", notes: "", date: today,
  });

  const load = async () => {
    setLoading(true);
    try {
      const data = await sleepService.list({ limit: 30 });
      setLogs(data.logs || []);
      setStats({ avg_duration: data.avg_duration, avg_quality: data.avg_quality });
    } catch { toast.error("Failed to load sleep data"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const previewDuration = () => {
    if (!form.bedtime || !form.wake_time) return null;
    const ms = new Date(form.wake_time).getTime() - new Date(form.bedtime).getTime();
    if (ms <= 0) return null;
    const h = ms / 3600000;
    return Math.round(h * 10) / 10;
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await sleepService.create({
        ...form,
        quality_score: form.quality_score ? Number(form.quality_score) : undefined,
        deep_sleep_hours: form.deep_sleep_hours ? Number(form.deep_sleep_hours) : undefined,
        rem_sleep_hours: form.rem_sleep_hours ? Number(form.rem_sleep_hours) : undefined,
        interruptions: Number(form.interruptions),
      });
      toast.success("Sleep logged! 🌙");
      setShowForm(false);
      load();
    } catch { toast.error("Failed to save sleep log"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try { await sleepService.remove(id); toast.success("Deleted"); load(); }
    catch { toast.error("Delete failed"); }
  };

  const chartData = [...logs].reverse().slice(-14);
  const duration = previewDuration();
  const sleepWarning = duration !== null && (duration < 6 || duration > 10);

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Sleep Tracker</h1>
            <p className="text-muted-foreground">Monitor sleep duration, quality and patterns</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="gap-2"><Plus className="h-4 w-4" /> Log Sleep</Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Avg Duration", value: `${stats?.avg_duration || 0}h`, icon: "⏱️" },
            { label: "Avg Quality", value: QUALITY_LABELS[Math.round(stats?.avg_quality || 0)] || "N/A", icon: "⭐" },
            { label: "Total Nights", value: logs.length, icon: "🌙" },
            { label: "Best Sleep", value: logs.length ? `${Math.max(...logs.map((l: any) => l.duration_hours))}h` : "—", icon: "🏆" },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5 text-center shadow-card">
              <div className="text-2xl mb-1">{s.icon}</div>
              <p className="text-xl font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Add form */}
        {showForm && (
          <form onSubmit={handleAdd} className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
            <h2 className="font-semibold text-lg text-card-foreground">Log Sleep Session</h2>
            {duration !== null && (
              <div className={`p-3 rounded-xl text-sm font-medium flex items-center gap-2 ${sleepWarning ? "bg-yellow-500/10 border border-yellow-500/20 text-yellow-600" : "bg-emerald-500/10 border border-emerald-500/20 text-emerald-600"}`}>
                <Moon className="h-4 w-4" />
                Sleep duration: {duration}h
                {duration < 6 && " — Too little. Adults need 7-9 hours."}
                {duration > 10 && " — Unusually long. Consider checking with a doctor."}
                {duration >= 7 && duration <= 9 && " — Perfect range! ✅"}
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Bedtime *</Label>
                <Input type="datetime-local" value={form.bedtime} onChange={set("bedtime")} required />
              </div>
              <div className="space-y-1.5">
                <Label>Wake Time *</Label>
                <Input type="datetime-local" value={form.wake_time} onChange={set("wake_time")} required />
              </div>
              <div className="space-y-1.5">
                <Label>Date *</Label>
                <Input type="date" value={form.date} onChange={set("date")} required />
              </div>
              <div className="space-y-1.5">
                <Label>Quality Score (1-5)</Label>
                <select value={form.quality_score} onChange={set("quality_score")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">Auto-calculate</option>
                  {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} — {QUALITY_LABELS[n]}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Deep Sleep (hours)</Label>
                <Input type="number" value={form.deep_sleep_hours} onChange={set("deep_sleep_hours")} placeholder="Optional" step="0.1" />
              </div>
              <div className="space-y-1.5">
                <Label>REM Sleep (hours)</Label>
                <Input type="number" value={form.rem_sleep_hours} onChange={set("rem_sleep_hours")} placeholder="Optional" step="0.1" />
              </div>
              <div className="space-y-1.5">
                <Label>Night Interruptions</Label>
                <Input type="number" value={form.interruptions} onChange={set("interruptions")} min="0" max="20" placeholder="0" />
              </div>
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Input value={form.notes} onChange={set("notes")} placeholder="e.g. Had coffee late, felt stressed..." />
              </div>
            </div>
            <div className="flex gap-3">
              <Button type="submit" disabled={saving} className="gap-2">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Save</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        )}

        {/* Chart */}
        {chartData.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-semibold text-lg text-card-foreground mb-4">Sleep Duration Trend</h2>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tickFormatter={d => new Date(d).toLocaleDateString("en", { month: "short", day: "numeric" })} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis domain={[0, 12]} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} formatter={(v: any) => [`${v}h`, "Duration"]} />
                <Area type="monotone" dataKey="duration_hours" stroke="hsl(var(--chart-4))" fill="hsl(var(--chart-4) / 0.15)" strokeWidth={2} name="Duration" />
                <Area type="monotone" dataKey="quality_score" stroke="hsl(var(--chart-1))" fill="hsl(var(--chart-1) / 0.10)" strokeWidth={1.5} strokeDasharray="4 2" name="Quality (x2)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Log list */}
        <div className="rounded-2xl border border-border bg-card shadow-card">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold text-lg text-card-foreground">Sleep History</h2>
          </div>
          {logs.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Moon className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No sleep logs yet. Log your first night's sleep!</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {logs.map((l: any) => (
                <div key={l.id} className="flex items-center justify-between p-5 hover:bg-muted/20 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                      <Moon className="h-5 w-5 text-purple-500" />
                    </div>
                    <div>
                      <p className="font-medium text-card-foreground">{l.duration_hours}h sleep</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(l.bedtime).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })} → {new Date(l.wake_time).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })}
                        {" • "}{new Date(l.date).toLocaleDateString("en", { month: "short", day: "numeric" })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="flex items-center gap-1 justify-end">
                        {[1,2,3,4,5].map(s => <Star key={s} className={`h-3 w-3 ${s <= (l.quality_score || 0) ? "text-yellow-400 fill-yellow-400" : "text-muted"}`} />)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{QUALITY_LABELS[l.quality_score] || "?"}</p>
                    </div>
                    <button onClick={() => handleDelete(l.id)} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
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
