import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { mealService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Loader2, Search, Utensils, Flame } from "lucide-react";
import { toast } from "sonner";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack", "pre-workout", "post-workout"];
const MACRO_COLORS = ["#f97316", "#3b82f6", "#22c55e", "#a855f7"];

export default function NutritionPage() {
  const [meals, setMeals] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searching, setSearching] = useState(false);
  const [foodResults, setFoodResults] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [form, setForm] = useState({ meal_type: "breakfast", food_name: "", quantity: "1", unit: "serving", calories: "", protein: "", carbs: "", fat: "", date: new Date().toISOString().split("T")[0], time: "" });

  const load = async () => {
    setLoading(true);
    try {
      const [m, s] = await Promise.all([
        mealService.list({ date: selectedDate }),
        mealService.dailySummary(selectedDate),
      ]);
      setMeals(m); setSummary(s);
    } catch { toast.error("Failed to load meals"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [selectedDate]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const searchFood = async () => {
    if (!form.food_name) return;
    setSearching(true);
    try {
      const results = await mealService.searchFood(form.food_name);
      setFoodResults(results);
    } catch { toast.error("Food search failed"); }
    finally { setSearching(false); }
  };

  const selectFood = (food: any) => {
    const qty = Number(form.quantity) * 100;
    setForm(p => ({
      ...p, food_name: food.name,
      calories: Math.round(food.calories_per_100g * qty / 100).toString(),
      protein: Math.round(food.protein_per_100g * qty / 100 * 10).toString(),
      carbs: Math.round(food.carbs_per_100g * qty / 100 * 10).toString(),
      fat: Math.round(food.fat_per_100g * qty / 100 * 10).toString(),
    }));
    setFoodResults([]);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await mealService.create({ ...form, quantity: Number(form.quantity), calories: form.calories ? Number(form.calories) : undefined, protein: form.protein ? Number(form.protein) : undefined, carbs: form.carbs ? Number(form.carbs) : undefined, fat: form.fat ? Number(form.fat) : undefined });
      toast.success("Meal logged! 🍽️");
      setShowForm(false);
      setFoodResults([]);
      setForm({ meal_type: "breakfast", food_name: "", quantity: "1", unit: "serving", calories: "", protein: "", carbs: "", fat: "", date: selectedDate, time: "" });
      load();
    } catch { toast.error("Failed to log meal"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try { await mealService.remove(id); toast.success("Deleted"); load(); }
    catch { toast.error("Delete failed"); }
  };

  const mealsByType = MEAL_TYPES.reduce((acc: any, t) => {
    acc[t] = meals.filter(m => m.meal_type === t);
    return acc;
  }, {});

  const macroData = summary ? [
    { name: "Carbs", value: Math.round(summary.total_carbs || 0), unit: "g" },
    { name: "Protein", value: Math.round(summary.total_protein || 0), unit: "g" },
    { name: "Fat", value: Math.round(summary.total_fat || 0), unit: "g" },
    { name: "Fiber", value: Math.round(summary.total_fiber || 0), unit: "g" },
  ].filter(m => m.value > 0) : [];

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Nutrition Tracker</h1>
            <p className="text-muted-foreground">Log meals — nutrition auto-filled from food database</p>
          </div>
          <div className="flex items-center gap-3">
            <Input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="w-auto" />
            <Button onClick={() => setShowForm(!showForm)} className="gap-2"><Plus className="h-4 w-4" /> Log Meal</Button>
          </div>
        </div>

        {/* Daily summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Calories", value: `${Math.round(summary?.total_calories || 0)} kcal`, color: "text-orange-500 bg-orange-500/10" },
            { label: "Protein", value: `${Math.round(summary?.total_protein || 0)}g`, color: "text-blue-500 bg-blue-500/10" },
            { label: "Carbohydrates", value: `${Math.round(summary?.total_carbs || 0)}g`, color: "text-emerald-500 bg-emerald-500/10" },
            { label: "Fat", value: `${Math.round(summary?.total_fat || 0)}g`, color: "text-purple-500 bg-purple-500/10" },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5 shadow-card">
              <p className={`text-2xl font-bold ${s.color.split(" ")[0]}`}>{s.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Macro pie */}
        {macroData.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-semibold text-lg text-card-foreground mb-2">Macro Breakdown</h2>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={macroData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}g`}>
                    {macroData.map((_, i) => <Cell key={i} fill={MACRO_COLORS[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v: any, n: any, p: any) => [`${v}g`, n]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Add form */}
        {showForm && (
          <form onSubmit={handleAdd} className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
            <h2 className="font-semibold text-lg text-card-foreground">Log New Meal</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Meal Type</Label>
                <select value={form.meal_type} onChange={set("meal_type")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm capitalize">
                  {MEAL_TYPES.map(t => <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={form.date} onChange={set("date")} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Food Name *</Label>
                <div className="flex gap-2">
                  <Input value={form.food_name} onChange={set("food_name")} placeholder="Search or type food name" required className="flex-1" />
                  <Button type="button" variant="outline" onClick={searchFood} disabled={searching} className="gap-2">
                    {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Search
                  </Button>
                </div>
                {foodResults.length > 0 && (
                  <div className="mt-1 rounded-xl border border-border bg-card shadow-lg divide-y divide-border max-h-48 overflow-y-auto">
                    {foodResults.map((f: any) => (
                      <button key={f.id} type="button" onClick={() => selectFood(f)} className="w-full text-left p-3 hover:bg-muted/50 transition-colors">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-sm">{f.name}</span>
                          <span className="text-xs text-muted-foreground">{f.calories_per_100g} kcal/100g</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">P:{f.protein_per_100g}g C:{f.carbs_per_100g}g F:{f.fat_per_100g}g</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Quantity</Label>
                <Input type="number" value={form.quantity} onChange={set("quantity")} min="0.1" step="0.1" placeholder="1" />
              </div>
              <div className="space-y-1.5">
                <Label>Unit</Label>
                <select value={form.unit} onChange={set("unit")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                  {["serving","cup","bowl","plate","piece","slice","gram","ml","tbsp","tsp"].map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Calories (kcal)</Label>
                <Input type="number" value={form.calories} onChange={set("calories")} placeholder="Auto from search" />
              </div>
              <div className="space-y-1.5">
                <Label>Protein (g)</Label>
                <Input type="number" value={form.protein} onChange={set("protein")} placeholder="Optional" />
              </div>
              <div className="space-y-1.5">
                <Label>Carbs (g)</Label>
                <Input type="number" value={form.carbs} onChange={set("carbs")} placeholder="Optional" />
              </div>
              <div className="space-y-1.5">
                <Label>Fat (g)</Label>
                <Input type="number" value={form.fat} onChange={set("fat")} placeholder="Optional" />
              </div>
            </div>
            <div className="flex gap-3">
              <Button type="submit" disabled={saving} className="gap-2">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Save Meal</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        )}

        {/* Meals by type */}
        {MEAL_TYPES.map(type => mealsByType[type]?.length > 0 && (
          <div key={type} className="rounded-2xl border border-border bg-card shadow-card">
            <div className="p-4 border-b border-border flex items-center gap-2">
              <Utensils className="h-4 w-4 text-primary" />
              <h2 className="font-semibold text-card-foreground capitalize">{type}</h2>
              <span className="ml-auto text-sm text-muted-foreground">
                {Math.round(mealsByType[type].reduce((s: number, m: any) => s + (m.calories || 0), 0))} kcal
              </span>
            </div>
            <div className="divide-y divide-border">
              {mealsByType[type].map((m: any) => (
                <div key={m.id} className="flex items-center justify-between p-4 hover:bg-muted/20 transition-colors">
                  <div>
                    <p className="font-medium text-card-foreground">{m.food_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.quantity} {m.unit}
                      {m.protein ? ` • P:${m.protein}g` : ""}
                      {m.carbs ? ` • C:${m.carbs}g` : ""}
                      {m.fat ? ` • F:${m.fat}g` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-orange-500">{Math.round(m.calories || 0)} kcal</span>
                    <button onClick={() => handleDelete(m.id)} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {meals.length === 0 && !showForm && (
          <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-2xl">
            <Utensils className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No meals logged for {selectedDate}. Add your first meal!</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
