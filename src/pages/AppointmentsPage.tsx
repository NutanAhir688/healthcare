import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { appointmentService, doctorService } from "@/services/healthService";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Loader2, Calendar, CalendarCheck, CalendarX, Search, Clock } from "lucide-react";
import { toast } from "sonner";

const STATUS_STYLES: Record<string, string> = {
  scheduled: "bg-primary/10 text-primary border-primary/20",
  completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  cancelled: "bg-destructive/10 text-destructive border-destructive/20",
};

const APPT_TYPES = ["consultation", "follow-up", "check-up", "treatment", "emergency", "teleconsultation"];

export default function AppointmentsPage() {
  const { currentUser } = useAuth();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({ doctor_id: "", date: "", time: "10:00", type: "consultation", notes: "", duration_minutes: "30" });

  const load = async () => {
    setLoading(true);
    try {
      const [appts, docs] = await Promise.all([appointmentService.list(), doctorService.connections()]);
      setAppointments(appts);
      setDoctors(docs);
    } catch { toast.error("Failed to load appointments"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await appointmentService.create({ ...form, duration_minutes: Number(form.duration_minutes) });
      toast.success("Appointment booked! 📅");
      setShowForm(false);
      setForm({ doctor_id: "", date: "", time: "10:00", type: "consultation", notes: "", duration_minutes: "30" });
      load();
    } catch (err: any) { toast.error(err?.response?.data?.error || "Failed to book"); }
    finally { setSaving(false); }
  };

  const handleCancel = async (id: string) => {
    try { await appointmentService.updateStatus(id, "cancelled"); toast.success("Appointment cancelled"); load(); }
    catch { toast.error("Failed to cancel"); }
  };

  const handleComplete = async (id: string) => {
    try { await appointmentService.updateStatus(id, "completed"); toast.success("Marked as complete"); load(); }
    catch { toast.error("Failed to update"); }
  };

  const filtered = filter === "all" ? appointments : appointments.filter(a => a.status === filter);
  const upcoming = appointments.filter(a => a.status === "scheduled" && new Date(a.date) >= new Date());
  const past = appointments.filter(a => a.status === "completed" || new Date(a.date) < new Date());

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Appointments</h1>
            <p className="text-muted-foreground">Book and manage your doctor appointments</p>
          </div>
          {currentUser?.role === "user" && (
            <Button onClick={() => setShowForm(!showForm)} className="gap-2"><Plus className="h-4 w-4" /> Book Appointment</Button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Upcoming", value: upcoming.length, icon: <Calendar className="h-5 w-5" />, color: "text-primary bg-primary/10" },
            { label: "Completed", value: appointments.filter(a => a.status === "completed").length, icon: <CalendarCheck className="h-5 w-5" />, color: "text-emerald-500 bg-emerald-500/10" },
            { label: "Cancelled", value: appointments.filter(a => a.status === "cancelled").length, icon: <CalendarX className="h-5 w-5" />, color: "text-destructive bg-destructive/10" },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5 flex items-center gap-4 shadow-card">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${s.color}`}>{s.icon}</div>
              <div><p className="text-2xl font-bold text-foreground">{s.value}</p><p className="text-xs text-muted-foreground">{s.label}</p></div>
            </div>
          ))}
        </div>

        {/* Booking form */}
        {showForm && currentUser?.role === "user" && (
          <form onSubmit={handleAdd} className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
            <h2 className="font-semibold text-lg text-card-foreground">Book New Appointment</h2>
            {doctors.length === 0 ? (
              <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-700 text-sm">
                You need to connect with a doctor first. Go to <span className="font-medium">Doctor Search</span> to find and connect.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Select Doctor *</Label>
                  <select value={form.doctor_id} onChange={set("doctor_id")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" required>
                    <option value="">Choose doctor…</option>
                    {doctors.map((d: any) => (
                      <option key={d.doctor_id || d.id} value={d.doctor_id || d.id}>{d.doctor_name || d.name} — {d.specialization}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Appointment Type</Label>
                  <select value={form.type} onChange={set("type")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm capitalize">
                    {APPT_TYPES.map(t => <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Date *</Label>
                  <Input type="date" value={form.date} onChange={set("date")} min={new Date().toISOString().split("T")[0]} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Time *</Label>
                  <Input type="time" value={form.time} onChange={set("time")} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Duration (minutes)</Label>
                  <select value={form.duration_minutes} onChange={set("duration_minutes")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                    {["15","30","45","60","90"].map(d => <option key={d} value={d}>{d} min</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Notes / Reason</Label>
                  <Input value={form.notes} onChange={set("notes")} placeholder="Reason for visit…" />
                </div>
              </div>
            )}
            {doctors.length > 0 && (
              <div className="flex gap-3">
                <Button type="submit" disabled={saving} className="gap-2">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />} Book Appointment</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            )}
          </form>
        )}

        {/* Filter tabs */}
        <div className="flex gap-2 flex-wrap">
          {["all", "scheduled", "completed", "cancelled"].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all capitalize ${filter === f ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/30"}`}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Appointment list */}
        <div className="rounded-2xl border border-border bg-card shadow-card">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Calendar className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No {filter === "all" ? "" : filter} appointments found.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((a: any) => (
                <div key={a.id} className="p-5 hover:bg-muted/20 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl">🩺</div>
                      <div>
                        <p className="font-semibold text-card-foreground">
                          {currentUser?.role !== "doctor" ? (a.doctor_name || "Doctor") : (a.patient_name || "Patient")}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {a.specialization && `${a.specialization} • `}
                          <span className="capitalize">{a.type}</span> • {a.duration_minutes} min
                        </p>
                        {a.notes && <p className="text-xs text-muted-foreground mt-1 italic">{a.notes}</p>}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border capitalize ${STATUS_STYLES[a.status] || STATUS_STYLES.scheduled}`}>{a.status}</span>
                      <div className="text-right">
                        <p className="text-sm font-medium text-foreground">{new Date(a.date).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" })}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 justify-end"><Clock className="h-3 w-3" />{a.time}</p>
                      </div>
                    </div>
                  </div>
                  {a.status === "scheduled" && (
                    <div className="flex gap-2 mt-3">
                      {currentUser?.role === "doctor" && (
                        <Button size="sm" variant="outline" className="text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10 text-xs" onClick={() => handleComplete(a.id)}>
                          <CalendarCheck className="h-3.5 w-3.5 mr-1" /> Complete
                        </Button>
                      )}
                      <Button size="sm" variant="outline" className="text-destructive border-destructive/30 hover:bg-destructive/10 text-xs" onClick={() => handleCancel(a.id)}>
                        <CalendarX className="h-3.5 w-3.5 mr-1" /> Cancel
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
