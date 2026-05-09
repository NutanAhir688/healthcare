import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { doctorService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Search, UserPlus, Star, MapPin, Briefcase, DollarSign } from "lucide-react";
import { toast } from "sonner";

const SPECIALIZATIONS = ["All", "Cardiologist", "Endocrinologist", "Sports Medicine", "General Physician", "Dermatologist", "Neurologist", "Orthopedist", "Psychiatrist", "Pediatrician", "Gynecologist"];

export default function DoctorSearchPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [spec, setSpec] = useState("All");
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [requestedIds, setRequestedIds] = useState<Set<string>>(new Set());

  const search = async () => {
    setLoading(true);
    try {
      const data = await doctorService.search({ q: query, specialization: spec === "All" ? "" : spec });
      setDoctors(data);
    } catch { toast.error("Search failed"); }
    finally { setLoading(false); }
  };

  useEffect(() => { search(); }, [spec]);

  const handleRequest = async (doctorId: string, name: string) => {
    setRequestingId(doctorId);
    try {
      await doctorService.sendRequest(doctorId, `Hi Dr. ${name}, I'd like to connect with you for my health management.`);
      setRequestedIds(prev => new Set([...prev, doctorId]));
      toast.success(`Connection request sent to Dr. ${name}! ✅`);
    } catch (err: any) {
      const msg = err?.response?.data?.error || "Failed to send request";
      if (msg.includes("already")) { setRequestedIds(prev => new Set([...prev, doctorId])); toast.info("Request already sent"); }
      else toast.error(msg);
    } finally { setRequestingId(null); }
  };

  const renderStars = (rating: number) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} className={`h-3.5 w-3.5 ${n <= Math.round(rating) ? "text-yellow-400 fill-yellow-400" : "text-muted"}`} />
      ))}
      <span className="ml-1 text-xs text-muted-foreground">{rating?.toFixed(1)}</span>
    </div>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Find Doctors</h1>
          <p className="text-muted-foreground">Search verified doctors and send connection requests</p>
        </div>

        {/* Search bar */}
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && search()} placeholder="Search by name, clinic…" className="pl-10" />
          </div>
          <Button onClick={search} className="gap-2"><Search className="h-4 w-4" /> Search</Button>
        </div>

        {/* Specialization filter */}
        <div className="flex gap-2 flex-wrap">
          {SPECIALIZATIONS.map(s => (
            <button key={s} onClick={() => setSpec(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${spec === s ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/30 hover:border-primary/40"}`}>
              {s}
            </button>
          ))}
        </div>

        {/* Results */}
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : doctors.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-2xl">
            <Search className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No doctors found. Try a different search.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {doctors.map((d: any) => (
              <div key={d.id} className="rounded-2xl border border-border bg-card p-6 shadow-card hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4 mb-4">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-2xl flex-shrink-0">
                    {d.avatar ? <img src={`http://localhost:3001${d.avatar}`} alt="" className="h-14 w-14 rounded-full object-cover" /> : "👨‍⚕️"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-card-foreground">Dr. {d.name}</p>
                    <p className="text-sm text-primary font-medium">{d.specialization}</p>
                    {d.rating > 0 && renderStars(d.rating)}
                  </div>
                </div>
                <div className="space-y-1.5 mb-4">
                  {d.clinic_name && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5 flex-shrink-0" />{d.clinic_name}</p>
                  )}
                  {d.clinic_address && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 flex-shrink-0" />{d.clinic_address}</p>
                  )}
                  {d.experience_years && (
                    <p className="text-xs text-muted-foreground">{d.experience_years} years experience</p>
                  )}
                  {d.consultation_fee && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5"><DollarSign className="h-3.5 w-3.5" />₹{d.consultation_fee} / consultation</p>
                  )}
                </div>
                <Button size="sm" className="w-full gap-2"
                  disabled={requestingId === d.id || requestedIds.has(d.id)}
                  onClick={() => handleRequest(d.id, d.name)}
                  variant={requestedIds.has(d.id) ? "outline" : "default"}>
                  {requestingId === d.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                  {requestedIds.has(d.id) ? "Request Sent ✓" : "Connect"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
