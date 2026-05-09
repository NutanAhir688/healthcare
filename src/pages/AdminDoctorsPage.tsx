import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { adminService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, XCircle, Star, RefreshCw, UserCheck } from "lucide-react";
import { toast } from "sonner";

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");

  const load = async () => {
    setLoading(true);
    try { setDoctors(await adminService.getDoctors()); }
    catch { toast.error("Failed to load doctors"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (id: string, name: string) => {
    setProcessingId(id);
    try { await adminService.approveDoctor(id); toast.success(`Dr. ${name} approved! ✅`); load(); }
    catch { toast.error("Approval failed"); }
    finally { setProcessingId(null); }
  };

  const handleReject = async (id: string, name: string) => {
    setProcessingId(id);
    try { await adminService.rejectDoctor(id); toast.success(`Dr. ${name} rejected`); load(); }
    catch { toast.error("Rejection failed"); }
    finally { setProcessingId(null); }
  };

  const pending = doctors.filter(d => !d.is_approved);
  const approved = doctors.filter(d => d.is_approved);
  const visible = filter === "pending" ? pending : filter === "approved" ? approved : doctors;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Doctor Management</h1>
            <p className="text-muted-foreground">{doctors.length} doctors • {pending.length} pending approval</p>
          </div>
          <Button variant="outline" onClick={load} className="gap-2"><RefreshCw className="h-4 w-4" /> Refresh</Button>
        </div>

        {pending.length > 0 && (
          <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/5 p-4">
            <p className="text-yellow-700 font-medium">⚠️ {pending.length} doctor{pending.length > 1 ? "s" : ""} need your approval before they can accept patients</p>
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-2">
          {[["all", "All Doctors"], ["pending", `Pending (${pending.length})`], ["approved", `Approved (${approved.length})`]].map(([f, l]) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${filter === f ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/30"}`}>{l}</button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {visible.map(d => (
              <div key={d.id} className={`rounded-2xl border bg-card p-5 shadow-card ${!d.is_approved ? "border-yellow-500/30" : "border-border"}`}>
                <div className="flex items-start gap-4 mb-4">
                  <div className="h-12 w-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-2xl flex-shrink-0">👨‍⚕️</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-card-foreground">Dr. {d.name}</p>
                      {d.is_verified && <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" title="Verified" />}
                    </div>
                    <p className="text-sm text-primary font-medium">{d.specialization || "General"}</p>
                    <p className="text-xs text-muted-foreground">{d.email}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${d.is_approved ? "bg-emerald-500/10 text-emerald-600" : "bg-yellow-500/10 text-yellow-600"}`}>
                    {d.is_approved ? "Approved" : "Pending"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mb-4">
                  {d.clinic_name && <p>🏥 {d.clinic_name}</p>}
                  {d.experience_years && <p>📅 {d.experience_years} yrs experience</p>}
                  {d.license_number && <p>🪪 {d.license_number}</p>}
                  {d.total_patients > 0 && <p>👥 {d.total_patients} patients</p>}
                  {d.consultation_fee && <p>💰 ₹{d.consultation_fee}</p>}
                  {d.rating > 0 && <p className="flex items-center gap-1">⭐ {d.rating?.toFixed(1)} rating</p>}
                </div>

                {!d.is_approved && (
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1 bg-emerald-500 hover:bg-emerald-600 gap-1.5"
                      disabled={processingId === d.id} onClick={() => handleApprove(d.id, d.name)}>
                      {processingId === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />} Approve
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1 text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5"
                      disabled={processingId === d.id} onClick={() => handleReject(d.id, d.name)}>
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                )}
                {d.is_approved && (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Active on platform
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
