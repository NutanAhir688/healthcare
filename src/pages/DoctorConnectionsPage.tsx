import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { doctorService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Loader2, UserMinus, MessageSquare, Calendar, Star, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export default function DoctorConnectionsPage() {
  const { currentUser } = useAuth();
  const [connections, setConnections] = useState<any[]>([]);
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const [conns, reqs] = await Promise.all([doctorService.connections(), doctorService.getMyRequests()]);
      setConnections(conns);
      setMyRequests(reqs);
    } catch { toast.error("Failed to load connections"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDisconnect = async (connectionId: string, name: string) => {
    if (!confirm(`Disconnect from Dr. ${name}?`)) return;
    setRemovingId(connectionId);
    try {
      await doctorService.disconnect(connectionId);
      toast.success(`Disconnected from Dr. ${name}`);
      load();
    } catch { toast.error("Disconnect failed"); }
    finally { setRemovingId(null); }
  };

  const pending = myRequests.filter(r => r.status === "pending");
  const rejected = myRequests.filter(r => r.status === "rejected");

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">My Doctors</h1>
            <p className="text-muted-foreground">Manage your doctor connections and requests</p>
          </div>
          <Button onClick={() => navigate("/doctor/search")} className="gap-2">
            + Find Doctors
          </Button>
        </div>

        {/* Active connections */}
        {connections.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-semibold text-lg text-card-foreground">
              ✅ Connected Doctors ({connections.length})
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {connections.map(c => (
                <div key={c.id} className="rounded-2xl border border-emerald-500/20 bg-card p-5 shadow-card hover:shadow-lg transition-shadow">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-2xl flex-shrink-0">
                      {c.doctor_avatar ? <img src={`http://localhost:3001${c.doctor_avatar}`} alt="" className="h-14 w-14 rounded-full object-cover" /> : "👨‍⚕️"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-card-foreground">{c.doctor_name}</p>
                      <p className="text-sm text-primary font-medium">{c.specialization}</p>
                      {c.rating > 0 && (
                        <div className="flex items-center gap-0.5 mt-0.5">
                          {[1,2,3,4,5].map(n => <Star key={n} className={`h-3 w-3 ${n <= Math.round(c.rating) ? "text-yellow-400 fill-yellow-400" : "text-muted"}`} />)}
                          <span className="text-xs text-muted-foreground ml-1">{c.rating?.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {(c.clinic_name || c.consultation_fee) && (
                    <div className="space-y-1 mb-4">
                      {c.clinic_name && <p className="text-xs text-muted-foreground flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{c.clinic_name}</p>}
                      {c.consultation_fee && <p className="text-xs text-muted-foreground">💰 ₹{c.consultation_fee} / visit</p>}
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground mb-4">
                    Connected since {new Date(c.connected_at).toLocaleDateString("en", { month: "long", year: "numeric" })}
                  </p>

                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1 gap-1.5" onClick={() => navigate("/appointments")}>
                      <Calendar className="h-3.5 w-3.5" /> Book Appt
                    </Button>
                    <button
                      onClick={() => handleDisconnect(c.id, c.doctor_name)}
                      disabled={removingId === c.id}
                      className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                      title="Disconnect"
                    >
                      {removingId === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserMinus className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pending requests */}
        {pending.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-lg text-card-foreground">⏳ Pending Requests ({pending.length})</h2>
            <div className="divide-y divide-border border border-border rounded-2xl bg-card shadow-card">
              {pending.map(r => (
                <div key={r.id} className="flex items-center justify-between p-5">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-yellow-500/10 flex items-center justify-center text-xl">👨‍⚕️</div>
                    <div>
                      <p className="font-medium text-card-foreground">{r.doctor_name}</p>
                      <p className="text-sm text-muted-foreground">{r.specialization}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-500/10 text-yellow-600">Awaiting Response</span>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Rejected */}
        {rejected.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-lg text-card-foreground">❌ Rejected Requests</h2>
            <div className="divide-y divide-border border border-border rounded-2xl bg-card shadow-card">
              {rejected.map(r => (
                <div key={r.id} className="flex items-center justify-between p-5">
                  <div>
                    <p className="font-medium text-card-foreground">{r.doctor_name}</p>
                    <p className="text-xs text-muted-foreground">{r.specialization}</p>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-destructive/10 text-destructive">Rejected</span>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {connections.length === 0 && myRequests.length === 0 && (
          <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-2xl">
            <div className="text-5xl mb-4">👨‍⚕️</div>
            <p className="font-medium text-lg">No doctors connected yet</p>
            <p className="text-sm mt-1 mb-6">Search for doctors and send connection requests to get started</p>
            <Button onClick={() => navigate("/doctor/search")}>Find Doctors</Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
