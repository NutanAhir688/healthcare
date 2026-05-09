import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { goalsService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Loader2, Target, TrendingUp, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";

const GOAL_TYPES = [
  { id: "steps", label: "Steps", unit: "steps", icon: "👣", defaultTarget: 10000 },
  { id: "weight", label: "Weight", unit: "kg", icon: "⚖️", defaultTarget: 65 },
  { id: "calories", label: "Calorie Burn", unit: "kcal", icon: "🔥", defaultTarget: 500 },
  { id: "water", label: "Water Intake", unit: "ml", icon: "💧", defaultTarget: 2500 },
  { id: "sleep", label: "Sleep Duration", unit: "hours", icon: "🌙", defaultTarget: 8 },
  { id: "exercise", label: "Exercise", unit: "minutes", icon: "🏃", defaultTarget: 60 },
  { id: "custom", label: "Custom", unit: "", icon: "🎯", defaultTarget: 100 },
];

const STATUS_COLORS: Record<string, string> = {
  active: "text-primary bg-primary/10",
  completed: "text-emerald-500 bg-emerald-500/10",
  paused: "text-yellow-500 bg-yellow-500/10",
};

export default function GoalsPage() {
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ type: "steps", title: "", target_value: "10000", unit: "steps", start_date: new Date().toISOString().split("T")[0], end_date: "" });

  const load = async () => {
    setLoading(true);
    try { setGoals(await goalsService.list()); }
    catch { toast.error("Failed to load goals"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const handleTypeChange = (type: string) => {
    const gt = GOAL_TYPES.find(g => g.id === type);
    setForm(p => ({ ...p, type, unit: gt?.unit || "", target_value: gt?.defaultTarget?.toString() || "", title: gt?.label || "" }));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await goalsService.create({ ...form, target_value: Number(form.target_value) });
      toast.success("Goal set! 🎯");
      setShowForm(false);
      load();
    } catch { toast.error("Failed to create goal"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try { await goalsService.remove(id); toast.success("Goal removed"); load(); }
    catch { toast.error("Delete failed"); }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try { await goalsService.update(id, { status }); load(); }
    catch { toast.error("Update failed"); }
  };

  const activeGoals = goals.filter(g => g.status === "active");
  const completedGoals = goals.filter(g => g.status === "completed");

  const ProgressBar = ({ goal }: { goal: any }) => {
    const p = Math.min(100, goal.progress || 0);
    const color = p >= 100 ? "bg-emerald-500" : p >= 70 ? "bg-primary" : p >= 40 ? "bg-yellow-500" : "bg-orange-500";
    return (
      <div>
        <div className="flex justify-between text-sm mb-1.5">
          <span className="text-card-foreground font-medium">{goal.title}</span>
          <span className="text-muted-foreground">{goal.current_value?.toFixed(0)} / {goal.target_value} {goal.unit}</span>
        </div>
        <div className="h-2.5 bg-muted rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${p}%` }} />
        </div>
        <div className="flex justify-between mt-1">
          <span className={`text-xs font-medium ${p >= 100 ? "text-emerald-500" : "text-muted-foreground"}`}>{p}% complete</span>
          {goal.end_date && <span className="text-xs text-muted-foreground">Due: {new Date(goal.end_date).toLocaleDateString()}</span>}
        </div>
      </div>
    );
  };

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Health Goals</h1>
            <p className="text-muted-foreground">Set and track your wellness goals — progress auto-synced from your logs</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="gap-2"><Plus className="h-4 w-4" /> New Goal</Button>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Active Goals", value: activeGoals.length, icon: <Target className="h-5 w-5" />, color: "text-primary bg-primary/10" },
            { label: "Completed", value: completedGoals.length, icon: <CheckCircle2 className="h-5 w-5" />, color: "text-emerald-500 bg-emerald-500/10" },
            { label: "Avg Progress", value: `${activeGoals.length ? Math.round(activeGoals.reduce((s, g) => s + (g.progress || 0), 0) / activeGoals.length) : 0}%`, icon: <TrendingUp className="h-5 w-5" />, color: "text-blue-500 bg-blue-500/10" },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5 flex items-center gap-4 shadow-card">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${s.color}`}>{s.icon}</div>
              <div><p className="text-2xl font-bold text-foreground">{s.value}</p><p className="text-xs text-muted-foreground">{s.label}</p></div>
            </div>
          ))}
        </div>

        {/* Add form */}
        {showForm && (
          <form onSubmit={handleAdd} className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
            <h2 className="font-semibold text-lg text-card-foreground">Create New Goal</h2>
            <div className="flex flex-wrap gap-2">
              {GOAL_TYPES.map(g => (
                <button key={g.id} type="button" onClick={() => handleTypeChange(g.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition-all flex items-center gap-1.5 ${form.type === g.id ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/30 hover:border-primary/40"}`}>
                  <span>{g.icon}</span>{g.label}
                </button>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Goal Title</Label>
                <Input value={form.title} onChange={set("title")} placeholder={GOAL_TYPES.find(g => g.id === form.type)?.label} />
              </div>
              <div className="space-y-1.5">
                <Label>Target Value *</Label>
                <Input type="number" value={form.target_value} onChange={set("target_value")} required />
              </div>
              <div className="space-y-1.5">
                <Label>Unit</Label>
                <Input value={form.unit} onChange={set("unit")} placeholder="steps, kg, ml…" />
              </div>
              <div className="space-y-1.5">
                <Label>Start Date</Label>
                <Input type="date" value={form.start_date} onChange={set("start_date")} />
              </div>
              <div className="space-y-1.5">
                <Label>End Date (optional)</Label>
                <Input type="date" value={form.end_date} onChange={set("end_date")} />
              </div>
            </div>
            <div className="flex gap-3">
              <Button type="submit" disabled={saving} className="gap-2">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Create Goal</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        )}

        {/* Active Goals */}
        {activeGoals.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-6">
            <h2 className="font-semibold text-lg text-card-foreground flex items-center gap-2"><Target className="h-5 w-5 text-primary" /> Active Goals</h2>
            {activeGoals.map((g: any) => (
              <div key={g.id} className="space-y-3 p-4 rounded-xl bg-muted/20 border border-border">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{GOAL_TYPES.find(t => t.id === g.type)?.icon || "🎯"}</span>
                  <div className="flex-1"><ProgressBar goal={g} /></div>
                  <div className="flex gap-1">
                    {(g.progress || 0) >= 100 && (
                      <button onClick={() => handleStatusChange(g.id, "completed")} title="Mark Complete" className="p-1.5 text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors">
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    )}
                    <button onClick={() => handleDelete(g.id)} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Completed goals */}
        {completedGoals.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-3">
            <h2 className="font-semibold text-lg text-card-foreground flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-500" /> Completed Goals 🎉</h2>
            {completedGoals.map((g: any) => (
              <div key={g.id} className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{GOAL_TYPES.find(t => t.id === g.type)?.icon || "🎯"}</span>
                  <div>
                    <p className="font-medium text-card-foreground">{g.title}</p>
                    <p className="text-xs text-muted-foreground">{g.target_value} {g.unit}</p>
                  </div>
                </div>
                <button onClick={() => handleDelete(g.id)} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        )}

        {goals.length === 0 && !showForm && (
          <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-2xl">
            <Target className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No goals set yet.</p>
            <p className="text-sm mt-1">Set your first health goal to start tracking progress!</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
