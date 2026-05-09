import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { vitalsService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Loader2, Heart, AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const VITAL_TYPES = [
  { id: "blood_pressure", label: "Blood Pressure", unit: "mmHg", twoValues: true, placeholder1: "Systolic (120)", placeholder2: "Diastolic (80)" },
  { id: "heart_rate", label: "Heart Rate", unit: "bpm", twoValues: false, placeholder1: "e.g. 72" },
  { id: "spo2", label: "SpO₂ (Blood Oxygen)", unit: "%", twoValues: false, placeholder1: "e.g. 98" },
  { id: "weight", label: "Weight", unit: "kg", twoValues: false, placeholder1: "e.g. 68.5" },
  { id: "temperature", label: "Body Temperature", unit: "°C", twoValues: false, placeholder1: "e.g. 37.0" },
  { id: "blood_glucose", label: "Blood Glucose", unit: "mg/dL", twoValues: false, placeholder1: "e.g. 95" },
  { id: "height", label: "Height", unit: "cm", twoValues: false, placeholder1: "e.g. 165" },
];

const getBPStatus = (sys: number, dia: number) => {
  if (sys < 90 || dia < 60) return { label: "Low BP", color: "text-blue-500", bg: "bg-blue-500/10" };
  if (sys <= 120 && dia <= 80) return { label: "Normal ✅", color: "text-emerald-500", bg: "bg-emerald-500/10" };
  if (sys <= 130 && dia <= 80) return { label: "Elevated", color: "text-yellow-500", bg: "bg-yellow-500/10" };
  if (sys <= 140 || dia <= 90) return { label: "Stage 1 HBP", color: "text-orange-500", bg: "bg-orange-500/10" };
  return { label: "Stage 2 HBP ⚠️", color: "text-destructive", bg: "bg-destructive/10" };
};
const getSpO2Status = (v: number) => v >= 95 ? { label: "Normal ✅", color: "text-emerald-500" } : v >= 90 ? { label: "Low ⚠️", color: "text-orange-500" } : { label: "Critical 🚨", color: "text-destructive" };
const getHRStatus = (v: number) => v < 50 ? { label: "Very Low", color: "text-blue-500" } : v <= 100 ? { label: "Normal ✅", color: "text-emerald-500" } : { label: "Elevated ⚠️", color: "text-orange-500" };

export default function VitalsPage() {
  const [vitals, setVitals] = useState<any[]>([]);
  const [bmiData, setBmiData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeType, setActiveType] = useState("blood_pressure");
  const [form, setForm] = useState({ type: "blood_pressure", value1: "", value2: "", unit: "mmHg", notes: "", date: new Date().toISOString().split("T")[0], time: new Date().toTimeString().slice(0, 5) });

  const load = async () => {
    setLoading(true);
    try {
      const [v, bmi] = await Promise.all([vitalsService.list({ limit: 100 }), vitalsService.getBMI()]);
      setVitals(v); setBmiData(bmi);
    } catch { toast.error("Failed to load vitals"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleTypeChange = (type: string) => {
    const vt = VITAL_TYPES.find(v => v.id === type);
    setActiveType(type);
    setForm(p => ({ ...p, type, value1: "", value2: "", unit: vt?.unit || "" }));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await vitalsService.create({ ...form, value1: Number(form.value1), value2: form.value2 ? Number(form.value2) : undefined });
      toast.success("Vital recorded! ✅");
      setShowForm(false);
      load();
    } catch { toast.error("Failed to save vital"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try { await vitalsService.remove(id); toast.success("Deleted"); load(); }
    catch { toast.error("Delete failed"); }
  };

  const getLatest = (type: string) => vitals.filter(v => v.type === type).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
  const getHistory = (type: string) => vitals.filter(v => v.type === type).reverse().slice(-14);
  const vt = VITAL_TYPES.find(v => v.id === activeType);

  const latestBP = vitals.find(v => v.type === "blood_pressure");
  const latestSpO2 = getLatest("spo2");
  const latestHR = getLatest("heart_rate");
  const bmiCategory = bmiData?.bmi < 18.5 ? "Underweight" : bmiData?.bmi < 25 ? "Normal" : bmiData?.bmi < 30 ? "Overweight" : "Obese";

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Vitals Monitor</h1>
            <p className="text-muted-foreground">Track BP, heart rate, SpO₂, weight and more</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="gap-2"><Plus className="h-4 w-4" /> Record Vital</Button>
        </div>

        {/* Key vitals cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* BMI */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="text-2xl mb-1">⚖️</div>
            <p className="text-2xl font-bold text-foreground">{bmiData?.bmi || "—"}</p>
            <p className="text-xs text-muted-foreground">BMI</p>
            {bmiData?.bmi && <p className={`text-xs font-medium mt-1 ${bmiData.bmi < 25 && bmiData.bmi >= 18.5 ? "text-emerald-500" : "text-orange-500"}`}>{bmiCategory}</p>}
          </div>
          {/* BP */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="text-2xl mb-1">❤️</div>
            <p className="text-2xl font-bold text-foreground">{latestBP ? `${latestBP.value1}/${latestBP.value2}` : "—"}</p>
            <p className="text-xs text-muted-foreground">Blood Pressure (mmHg)</p>
            {latestBP && <p className={`text-xs font-medium mt-1 ${getBPStatus(latestBP.value1, latestBP.value2).color}`}>{getBPStatus(latestBP.value1, latestBP.value2).label}</p>}
          </div>
          {/* SpO2 */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="text-2xl mb-1">🫁</div>
            <p className="text-2xl font-bold text-foreground">{latestSpO2 ? `${latestSpO2.value1}%` : "—"}</p>
            <p className="text-xs text-muted-foreground">SpO₂</p>
            {latestSpO2 && <p className={`text-xs font-medium mt-1 ${getSpO2Status(latestSpO2.value1).color}`}>{getSpO2Status(latestSpO2.value1).label}</p>}
          </div>
          {/* HR */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="text-2xl mb-1">💓</div>
            <p className="text-2xl font-bold text-foreground">{latestHR ? `${latestHR.value1} bpm` : "—"}</p>
            <p className="text-xs text-muted-foreground">Heart Rate</p>
            {latestHR && <p className={`text-xs font-medium mt-1 ${getHRStatus(latestHR.value1).color}`}>{getHRStatus(latestHR.value1).label}</p>}
          </div>
        </div>

        {/* Add form */}
        {showForm && (
          <form onSubmit={handleAdd} className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
            <h2 className="font-semibold text-lg text-card-foreground">Record Vital Sign</h2>
            <div className="flex flex-wrap gap-2">
              {VITAL_TYPES.map(v => (
                <button key={v.id} type="button" onClick={() => handleTypeChange(v.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${activeType === v.id ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/30 hover:border-primary/40"}`}>
                  {v.label}
                </button>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{vt?.label} {vt?.twoValues ? "(Systolic)" : `(${vt?.unit})`} *</Label>
                <Input type="number" value={form.value1} onChange={e => setForm(p => ({ ...p, value1: e.target.value }))} placeholder={vt?.placeholder1} step="0.1" required />
              </div>
              {vt?.twoValues && (
                <div className="space-y-1.5">
                  <Label>Diastolic (mmHg) *</Label>
                  <Input type="number" value={form.value2} onChange={e => setForm(p => ({ ...p, value2: e.target.value }))} placeholder={vt?.placeholder2} required />
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Date *</Label>
                <Input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} required />
              </div>
              <div className="space-y-1.5">
                <Label>Time</Label>
                <Input type="time" value={form.time} onChange={e => setForm(p => ({ ...p, time: e.target.value }))} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Notes</Label>
                <Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="e.g. After exercise, fasting" />
              </div>
            </div>
            {/* Live status preview */}
            {form.type === "blood_pressure" && form.value1 && form.value2 && (() => { const st = getBPStatus(Number(form.value1), Number(form.value2)); return <div className={`p-2 rounded-lg text-sm font-medium ${st.bg} ${st.color}`}>Status: {st.label}</div>; })()}
            {form.type === "spo2" && form.value1 && (() => { const st = getSpO2Status(Number(form.value1)); return <div className={`p-2 rounded-lg text-sm font-medium ${st.color} bg-muted/20`}>Status: {st.label}</div>; })()}
            <div className="flex gap-3">
              <Button type="submit" disabled={saving} className="gap-2">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Save</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        )}

        {/* Chart for selected vital */}
        {["blood_pressure", "heart_rate", "spo2", "weight"].map(type => {
          const hist = getHistory(type);
          if (hist.length < 2) return null;
          const vinfo = VITAL_TYPES.find(v => v.id === type);
          return (
            <div key={type} className="rounded-2xl border border-border bg-card p-6 shadow-card">
              <h2 className="font-semibold text-card-foreground mb-4">{vinfo?.label} Trend</h2>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={hist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tickFormatter={d => new Date(d).toLocaleDateString("en", { month: "short", day: "numeric" })} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} formatter={(v: any) => [`${v} ${vinfo?.unit}`, vinfo?.label]} />
                  <Line type="monotone" dataKey="value1" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} name={type === "blood_pressure" ? "Systolic" : vinfo?.label} />
                  {type === "blood_pressure" && <Line type="monotone" dataKey="value2" stroke="hsl(var(--chart-4))" strokeWidth={2} dot={{ r: 3 }} name="Diastolic" />}
                </LineChart>
              </ResponsiveContainer>
            </div>
          );
        })}

        {/* History table */}
        <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold text-lg text-card-foreground">All Readings</h2>
          </div>
          {vitals.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Heart className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No vitals recorded yet. Start tracking!</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {vitals.slice(0, 20).map((v: any) => {
                const vinfo = VITAL_TYPES.find(t => t.id === v.type);
                return (
                  <div key={v.id} className="flex items-center justify-between p-4 hover:bg-muted/20 transition-colors">
                    <div>
                      <p className="font-medium text-card-foreground capitalize">{vinfo?.label || v.type}</p>
                      <p className="text-xs text-muted-foreground">{new Date(v.date).toLocaleDateString()} {v.time ? `at ${v.time}` : ""}{v.notes ? ` • ${v.notes}` : ""}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-foreground">{v.value1}{v.value2 ? `/${v.value2}` : ""} <span className="text-xs text-muted-foreground font-normal">{v.unit}</span></span>
                      <button onClick={() => handleDelete(v.id)} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
