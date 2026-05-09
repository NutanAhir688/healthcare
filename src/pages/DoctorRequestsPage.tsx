import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { doctorService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Loader2, Check, X, MessageSquare, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";

export default function DoctorRequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try { setRequests(await doctorService.getRequests()); }
    catch { toast.error("Failed to load requests"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleAccept = async (id: string) => {
    setProcessingId(id);
    try { await doctorService.acceptRequest(id); toast.success("Patient accepted! ✅"); load(); }
    catch { toast.error("Failed to accept"); }
    finally { setProcessingId(null); }
  };

  const handleReject = async (id: string) => {
    setProcessingId(id);
    try { await doctorService.rejectRequest(id); toast.success("Request rejected"); load(); }
    catch { toast.error("Failed to reject"); }
    finally { setProcessingId(null); }
  };

  const pending = requests.filter(r => r.status === "pending");
  const others = requests.filter(r => r.status !== "pending");

  const calcAge = (dob: string) => dob ? Math.floor((Date.now() - new Date(dob).getTime()) / 31536000000) : null;

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Patient Requests</h1>
          <p className="text-muted-foreground">Review and respond to patient connection requests</p>
        </div>

        {/* Pending */}
        {pending.length > 0 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-lg text-card-foreground">⏳ Pending ({pending.length})</h2>
            {pending.map(r => (
              <div key={r.id} className="rounded-2xl border border-yellow-500/30 bg-yellow-500/5 p-5 shadow-card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl">
                      {r.patient_avatar ? <img src={`http://localhost:3001${r.patient_avatar}`} className="h-12 w-12 rounded-full object-cover" alt="" /> : "👤"}
                    </div>
                    <div>
                      <p className="font-semibold text-card-foreground">{r.patient_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {r.patient_email}
                        {r.gender ? ` • ${r.gender.charAt(0).toUpperCase() + r.gender.slice(1)}` : ""}
                        {r.date_of_birth ? ` • ${calcAge(r.date_of_birth)} yrs` : ""}
                        {r.occupation ? ` • ${r.occupation}` : ""}
                      </p>
                      {r.message && (
                        <p className="text-sm text-muted-foreground mt-1 italic">"{r.message}"</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">Requested {new Date(r.created_at).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleAccept(r.id)} disabled={processingId === r.id} className="bg-emerald-500 hover:bg-emerald-600 gap-1.5">
                      {processingId === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Accept
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleReject(r.id)} disabled={processingId === r.id} className="text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5">
                      <X className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-10 text-center text-muted-foreground shadow-card">
            <Check className="h-12 w-12 mx-auto mb-3 opacity-30 text-emerald-500" />
            <p className="font-medium">No pending requests</p>
            <p className="text-sm mt-1">You're all caught up!</p>
          </div>
        )}

        {/* History */}
        {others.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-lg text-card-foreground">Request History</h2>
            <div className="rounded-2xl border border-border bg-card shadow-card divide-y divide-border">
              {others.map(r => (
                <div key={r.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium text-card-foreground">{r.patient_name}</p>
                    <p className="text-xs text-muted-foreground">{r.patient_email} • {new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${r.status === "accepted" ? "bg-emerald-500/10 text-emerald-600" : "bg-destructive/10 text-destructive"}`}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
