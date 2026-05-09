import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { adminService } from "@/services/healthService";
import { Loader2, ToggleLeft, ToggleRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const FEATURE_DESCRIPTIONS: Record<string, string> = {
  activity_tracking: "Allow users to log workouts and physical activities",
  nutrition_tracking: "Allow users to log meals and track calories",
  sleep_tracking: "Allow users to track sleep patterns and quality",
  vitals_monitoring: "Allow users to track blood pressure, heart rate, SpO₂",
  ai_suggestions: "AI-powered personalized health recommendations",
  device_integration: "Apple Watch / Google Fit device sync",
  doctor_module: "Patient-doctor connectivity and messaging",
  medical_reports: "Upload and share medical reports with doctors",
  appointments: "Book and manage doctor appointments",
};

export default function AdminFeaturesPage() {
  const [features, setFeatures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try { setFeatures(await adminService.getFeatureToggles()); }
    catch { toast.error("Failed to load features"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleToggle = async (id: string, current: boolean, name: string) => {
    setTogglingId(id);
    try {
      await adminService.updateFeatureToggle(id, !current);
      toast.success(`${name} ${!current ? "enabled" : "disabled"}`);
      load();
    } catch { toast.error("Toggle failed"); }
    finally { setTogglingId(null); }
  };

  const enabled = features.filter(f => f.is_enabled);
  const disabled = features.filter(f => !f.is_enabled);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Feature Toggles</h1>
            <p className="text-muted-foreground">Enable or disable platform features for all users in real-time</p>
          </div>
          <Button variant="outline" onClick={load} className="gap-2"><RefreshCw className="h-4 w-4" /> Refresh</Button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
            <p className="text-3xl font-bold text-emerald-500">{enabled.length}</p>
            <p className="text-sm text-muted-foreground">Features Enabled</p>
          </div>
          <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-center">
            <p className="text-3xl font-bold text-destructive">{disabled.length}</p>
            <p className="text-sm text-muted-foreground">Features Disabled</p>
          </div>
        </div>

        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm text-muted-foreground"><span className="font-semibold text-primary">⚠️ Note:</span> Feature toggles apply globally. Disabling a feature hides it from all users immediately.</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : (
          <div className="space-y-3">
            {features.map(f => (
              <div key={f.id} className={`rounded-2xl border bg-card p-5 shadow-card transition-all ${f.is_enabled ? "border-border" : "border-border opacity-75"}`}>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-card-foreground">{f.display_name || f.name}</p>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${f.is_enabled ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
                        {f.is_enabled ? "ON" : "OFF"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{FEATURE_DESCRIPTIONS[f.name] || f.description || "Platform feature"}</p>
                    <p className="text-xs text-muted-foreground mt-1">Key: <code className="bg-muted px-1 py-0.5 rounded text-xs">{f.name}</code></p>
                  </div>
                  <button
                    onClick={() => handleToggle(f.id, f.is_enabled, f.display_name || f.name)}
                    disabled={togglingId === f.id}
                    className="flex-shrink-0 transition-colors"
                  >
                    {togglingId === f.id ? (
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    ) : f.is_enabled ? (
                      <ToggleRight className="h-10 w-10 text-emerald-500 hover:text-emerald-600 transition-colors cursor-pointer" />
                    ) : (
                      <ToggleLeft className="h-10 w-10 text-muted-foreground hover:text-primary transition-colors cursor-pointer" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
