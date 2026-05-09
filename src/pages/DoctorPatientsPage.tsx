import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { doctorService } from "@/services/healthService";
import { Loader2, Users, UserX, Activity, Moon, Heart } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export default function DoctorPatientsPage() {
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    doctorService.getPatients()
      .then(setPatients)
      .catch(() => toast.error("Failed to load patients"))
      .finally(() => setLoading(false));
  }, []);

  const loadAnalytics = async (patient: any) => {
    setSelectedPatient(patient);
    setLoadingAnalytics(true);
    try {
      const data = await doctorService.getPatientAnalytics(patient.id);
      setAnalytics(data);
    } catch { toast.error("Failed to load patient analytics"); }
    finally { setLoadingAnalytics(false); }
  };

  const calcAge = (dob: string) => dob ? Math.floor((Date.now() - new Date(dob).getTime()) / 31536000000) : null;
  const calcBMI = (w: number, h: number) => w && h ? Math.round(w / Math.pow(h / 100, 2) * 10) / 10 : null;

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">My Patients</h1>
          <p className="text-muted-foreground">{patients.length} active patient{patients.length !== 1 ? "s" : ""} connected</p>
        </div>

        {patients.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-2xl">
            <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No patients yet.</p>
            <p className="text-sm mt-1">Patients will appear here after you accept their connection requests.</p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Patient list */}
            <div className="lg:col-span-1 space-y-3">
              {patients.map(p => {
                const bmi = calcBMI(p.weight, p.height);
                const age = calcAge(p.date_of_birth);
                return (
                  <button key={p.id} onClick={() => loadAnalytics(p)}
                    className={`w-full text-left rounded-2xl border p-4 shadow-card hover:shadow-lg transition-all ${selectedPatient?.id === p.id ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-xl flex-shrink-0">
                        {p.avatar ? <img src={`http://localhost:3001${p.avatar}`} alt="" className="h-12 w-12 rounded-full object-cover" /> : "👤"}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-card-foreground truncate">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{age ? `${age} yrs` : ""}{p.gender ? ` • ${p.gender}` : ""}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg bg-muted/30 p-1.5">
                        <p className="text-sm font-bold text-foreground">{bmi || "—"}</p>
                        <p className="text-[10px] text-muted-foreground">BMI</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 p-1.5">
                        <p className="text-sm font-bold text-foreground">{p.avg_sleep || 0}h</p>
                        <p className="text-[10px] text-muted-foreground">Sleep</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 p-1.5">
                        <p className="text-sm font-bold text-foreground">{p.activities_last_7_days}</p>
                        <p className="text-[10px] text-muted-foreground">Workouts</p>
                      </div>
                    </div>
                    {p.last_appointment && (
                      <p className="text-xs text-muted-foreground mt-2">Last appt: {new Date(p.last_appointment.date).toLocaleDateString()}</p>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Analytics panel */}
            <div className="lg:col-span-2">
              {!selectedPatient ? (
                <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground h-full flex flex-col items-center justify-center">
                  <Users className="h-12 w-12 mb-3 opacity-30" />
                  <p>Select a patient to view their health analytics</p>
                </div>
              ) : loadingAnalytics ? (
                <div className="rounded-2xl border border-border bg-card p-12 flex justify-center items-center">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : analytics ? (
                <div className="space-y-4">
                  {/* Patient header */}
                  <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-3xl">
                        {analytics.patient?.avatar ? <img src={`http://localhost:3001${analytics.patient.avatar}`} className="h-16 w-16 rounded-full object-cover" alt="" /> : "👤"}
                      </div>
                      <div>
                        <p className="text-xl font-bold text-foreground">{analytics.patient?.name}</p>
                        <p className="text-sm text-muted-foreground">{analytics.patient?.email}</p>
                        {analytics.patient?.occupation && <p className="text-xs text-muted-foreground">{analytics.patient.occupation}</p>}
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-3 text-center">
                      {[
                        { label: "Blood Group", value: analytics.patient?.blood_group || "—" },
                        { label: "Weight", value: analytics.patient?.weight ? `${analytics.patient.weight}kg` : "—" },
                        { label: "Height", value: analytics.patient?.height ? `${analytics.patient.height}cm` : "—" },
                        { label: "BMI", value: calcBMI(analytics.patient?.weight, analytics.patient?.height) || "—" },
                      ].map(s => (
                        <div key={s.label} className="rounded-xl bg-muted/30 p-3">
                          <p className="font-bold text-foreground text-sm">{s.value}</p>
                          <p className="text-[10px] text-muted-foreground">{s.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Vitals */}
                  {analytics.vitals?.length > 0 && (
                    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                      <h3 className="font-semibold text-card-foreground mb-3 flex items-center gap-2"><Heart className="h-4 w-4 text-rose-500" /> Recent Vitals</h3>
                      <div className="grid grid-cols-2 gap-2">
                        {["blood_pressure", "heart_rate", "spo2", "weight"].map(type => {
                          const v = analytics.vitals.filter((x: any) => x.type === type).slice(-1)[0];
                          const labels: Record<string, string> = { blood_pressure: "Blood Pressure", heart_rate: "Heart Rate", spo2: "SpO₂", weight: "Weight" };
                          const units: Record<string, string> = { blood_pressure: "mmHg", heart_rate: "bpm", spo2: "%", weight: "kg" };
                          return !v ? null : (
                            <div key={type} className="rounded-xl bg-muted/20 p-3">
                              <p className="font-bold text-foreground">{v.value1}{v.value2 ? `/${v.value2}` : ""} <span className="text-xs font-normal text-muted-foreground">{units[type]}</span></p>
                              <p className="text-xs text-muted-foreground">{labels[type]} • {new Date(v.date).toLocaleDateString()}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Sleep */}
                  {analytics.sleep?.length > 0 && (
                    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                      <h3 className="font-semibold text-card-foreground mb-3 flex items-center gap-2"><Moon className="h-4 w-4 text-purple-500" /> Sleep (Last {analytics.sleep.length} nights)</h3>
                      <div className="flex gap-3">
                        <div className="flex-1 rounded-xl bg-muted/20 p-3 text-center">
                          <p className="text-xl font-bold">{(analytics.sleep.reduce((s: number, l: any) => s + l.duration_hours, 0) / analytics.sleep.length).toFixed(1)}h</p>
                          <p className="text-xs text-muted-foreground">Avg Duration</p>
                        </div>
                        <div className="flex-1 rounded-xl bg-muted/20 p-3 text-center">
                          <p className="text-xl font-bold">{(analytics.sleep.reduce((s: number, l: any) => s + (l.quality_score || 0), 0) / analytics.sleep.length).toFixed(1)}/5</p>
                          <p className="text-xs text-muted-foreground">Avg Quality</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Activities */}
                  {analytics.activities?.length > 0 && (
                    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                      <h3 className="font-semibold text-card-foreground mb-3 flex items-center gap-2"><Activity className="h-4 w-4 text-primary" /> Activity (Last 30 days)</h3>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-muted/20 p-3"><p className="font-bold">{analytics.activities.length}</p><p className="text-xs text-muted-foreground">Sessions</p></div>
                        <div className="rounded-xl bg-muted/20 p-3"><p className="font-bold">{Math.round(analytics.activities.reduce((s: number, a: any) => s + a.duration_minutes, 0))} min</p><p className="text-xs text-muted-foreground">Total Time</p></div>
                        <div className="rounded-xl bg-muted/20 p-3"><p className="font-bold">{Math.round(analytics.activities.reduce((s: number, a: any) => s + (a.calories_burned || 0), 0))} kcal</p><p className="text-xs text-muted-foreground">Burned</p></div>
                      </div>
                    </div>
                  )}

                  {/* Goals */}
                  {analytics.goals?.length > 0 && (
                    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                      <h3 className="font-semibold text-card-foreground mb-3">🎯 Active Goals</h3>
                      <div className="space-y-3">
                        {analytics.goals.map((g: any) => (
                          <div key={g.id}>
                            <div className="flex justify-between text-sm mb-1"><span>{g.title}</span><span className="text-muted-foreground">{g.current_value}/{g.target_value} {g.unit}</span></div>
                            <div className="h-2 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(100, (g.current_value / g.target_value) * 100)}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
