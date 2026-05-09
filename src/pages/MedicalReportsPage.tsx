import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { reportsService, doctorService } from "@/services/healthService";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, Trash2, Loader2, FileText, Share2, Eye, Download, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

const REPORT_TYPES = ["blood_test", "x-ray", "mri", "ct_scan", "ecg", "urine_test", "general", "prescription", "discharge_summary", "other"];

export default function MedicalReportsPage() {
  const { currentUser } = useAuth();
  const [reports, setReports] = useState<any[]>([]);
  const [sharedReports, setSharedReports] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", description: "", report_type: "general", date: new Date().toISOString().split("T")[0] });
  const [file, setFile] = useState<File | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      if (currentUser?.role === "doctor") {
        setSharedReports(await reportsService.sharedWithMe());
      } else {
        const [r, c] = await Promise.all([reportsService.list(), doctorService.connections()]);
        setReports(r); setConnections(c);
      }
    } catch { toast.error("Failed to load reports"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title) { toast.error("Title is required"); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) fd.append("file", file);
      await reportsService.upload(fd);
      toast.success("Report uploaded! 📄");
      setShowForm(false);
      setFile(null);
      setForm({ title: "", description: "", report_type: "general", date: new Date().toISOString().split("T")[0] });
      load();
    } catch { toast.error("Upload failed"); }
    finally { setUploading(false); }
  };

  const handleShare = async (reportId: string, doctorId: string) => {
    try {
      await reportsService.share(reportId, doctorId);
      toast.success("Report shared with doctor! ✅");
      setSharingId(null);
      load();
    } catch { toast.error("Failed to share"); }
  };

  const handleDelete = async (id: string) => {
    try { await reportsService.remove(id); toast.success("Deleted"); load(); }
    catch { toast.error("Delete failed"); }
  };

  const getIcon = (type: string) => {
    const icons: Record<string, string> = { blood_test: "🩸", "x-ray": "📡", mri: "🧲", ct_scan: "💿", ecg: "💓", urine_test: "🧪", prescription: "💊", general: "📄", discharge_summary: "🏥", other: "📎" };
    return icons[type] || "📄";
  };

  if (loading) return <DashboardLayout><div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;

  // Doctor view — shared reports
  if (currentUser?.role === "doctor") {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Shared Reports</h1>
            <p className="text-muted-foreground">Medical reports patients have shared with you</p>
          </div>
          {sharedReports.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-2xl">
              <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No reports shared with you yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-border border border-border rounded-2xl bg-card shadow-card">
              {sharedReports.map((r: any) => (
                <div key={r.id} className="p-5 flex items-start justify-between gap-4 hover:bg-muted/20 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl">{getIcon(r.report_type)}</div>
                    <div>
                      <p className="font-semibold text-card-foreground">{r.title}</p>
                      <p className="text-sm text-muted-foreground">From: {r.patient_name} • {new Date(r.date || r.created_at).toLocaleDateString()}</p>
                      {r.description && <p className="text-xs text-muted-foreground mt-1">{r.description}</p>}
                    </div>
                  </div>
                  {r.file_path && (
                    <a href={`http://localhost:3001${r.file_path}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-muted/50 transition-colors">
                      <Eye className="h-4 w-4" /> View
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Medical Reports</h1>
            <p className="text-muted-foreground">Upload and securely share your medical reports</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="gap-2"><Upload className="h-4 w-4" /> Upload Report</Button>
        </div>

        {/* Upload form */}
        {showForm && (
          <form onSubmit={handleUpload} className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
            <h2 className="font-semibold text-lg text-card-foreground">Upload Medical Report</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Report Title *</Label>
                <Input value={form.title} onChange={set("title")} placeholder="e.g. Blood Test - March 2026" required />
              </div>
              <div className="space-y-1.5">
                <Label>Report Type</Label>
                <select value={form.report_type} onChange={set("report_type")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm capitalize">
                  {REPORT_TYPES.map(t => <option key={t} value={t} className="capitalize">{t.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Report Date</Label>
                <Input type="date" value={form.date} onChange={set("date")} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Description</Label>
                <Input value={form.description} onChange={set("description")} placeholder="Optional description or notes" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>File (PDF, JPG, PNG — max 20MB)</Label>
                <div className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
                  onClick={() => document.getElementById("file-input")?.click()}>
                  <input id="file-input" type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e => setFile(e.target.files?.[0] || null)} />
                  {file ? (
                    <p className="text-sm font-medium text-primary">{file.name} ({(file.size / 1024 / 1024).toFixed(2)}MB)</p>
                  ) : (
                    <>
                      <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Click to upload or drag and drop</p>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <Button type="submit" disabled={uploading} className="gap-2">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        )}

        {/* Reports list */}
        {reports.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-2xl">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No reports uploaded yet. Upload your first medical document.</p>
          </div>
        ) : (
          <div className="border border-border rounded-2xl bg-card shadow-card overflow-hidden">
            <div className="p-5 border-b border-border">
              <h2 className="font-semibold text-lg text-card-foreground">My Reports ({reports.length})</h2>
            </div>
            <div className="divide-y divide-border">
              {reports.map((r: any) => {
                const shared = JSON.parse(r.shared_with || "[]");
                return (
                  <div key={r.id} className="p-5 hover:bg-muted/20 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl">{getIcon(r.report_type)}</div>
                        <div>
                          <p className="font-semibold text-card-foreground">{r.title}</p>
                          <p className="text-sm text-muted-foreground capitalize">
                            {r.report_type?.replace(/_/g, " ")} • {r.date ? new Date(r.date).toLocaleDateString() : ""}
                          </p>
                          {r.description && <p className="text-xs text-muted-foreground mt-1">{r.description}</p>}
                          {shared.length > 0 && (
                            <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1"><ShieldCheck className="h-3 w-3" />Shared with {shared.length} doctor(s)</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {r.file_path && (
                          <a href={`http://localhost:3001${r.file_path}`} target="_blank" rel="noreferrer"
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs hover:bg-muted/50 transition-colors">
                            <Eye className="h-3.5 w-3.5" /> View
                          </a>
                        )}
                        {connections.length > 0 && (
                          <div className="relative">
                            <button onClick={() => setSharingId(sharingId === r.id ? null : r.id)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs hover:bg-primary/10 hover:border-primary/40 text-primary transition-colors">
                              <Share2 className="h-3.5 w-3.5" /> Share
                            </button>
                            {sharingId === r.id && (
                              <div className="absolute right-0 top-9 bg-card border border-border rounded-xl shadow-lg z-10 min-w-48">
                                <p className="text-xs text-muted-foreground px-3 pt-3 pb-1 font-medium">Share with doctor:</p>
                                {connections.map((c: any) => (
                                  <button key={c.doctor_id || c.id} onClick={() => handleShare(r.id, c.doctor_id || c.id)}
                                    className={`w-full text-left px-3 py-2 text-sm hover:bg-muted/50 transition-colors ${shared.includes(c.doctor_id || c.id) ? "text-emerald-600" : ""}`}>
                                    {shared.includes(c.doctor_id || c.id) ? "✅ " : ""}{c.doctor_name || c.name}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                        <button onClick={() => handleDelete(r.id)} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
