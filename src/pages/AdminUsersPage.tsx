import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { adminService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Search, UserX, UserCheck, Shield, Edit2, Trash2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const load = async (q = query, role = roleFilter) => {
    setLoading(true);
    try {
      const data = await adminService.getUsers({ q, role, limit: 50 });
      setUsers(data.users || []); setTotal(data.total || 0);
    } catch { toast.error("Failed to load users"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const toggleActive = async (id: string, current: boolean) => {
    setProcessingId(id);
    try {
      await adminService.updateUser(id, { is_active: !current });
      toast.success(current ? "User deactivated" : "User activated");
      load();
    } catch { toast.error("Update failed"); }
    finally { setProcessingId(null); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete ${name}? This cannot be undone.`)) return;
    setProcessingId(id);
    try {
      await adminService.deleteUser(id);
      toast.success(`${name} deleted`);
      load();
    } catch { toast.error("Delete failed"); }
    finally { setProcessingId(null); }
  };

  const ROLE_COLORS: Record<string, string> = {
    user: "bg-primary/10 text-primary", doctor: "bg-emerald-500/10 text-emerald-600", admin: "bg-purple-500/10 text-purple-600",
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">User Management</h1>
            <p className="text-muted-foreground">{total} total users in the system</p>
          </div>
          <Button variant="outline" onClick={() => load()} className="gap-2"><RefreshCw className="h-4 w-4" /> Refresh</Button>
        </div>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && load(query, roleFilter)} placeholder="Search name or email…" className="pl-10" />
          </div>
          <div className="flex gap-2">
            {["", "user", "doctor", "admin"].map(r => (
              <button key={r} onClick={() => { setRoleFilter(r); load(query, r); }}
                className={`px-3 py-2 rounded-lg text-sm border capitalize transition-all ${roleFilter === r ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/30"}`}>
                {r || "All"}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No users found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-muted/30">
                  <tr>
                    {["Name", "Email", "Role", "Status", "Joined", "Actions"].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm">
                            {u.avatar ? <img src={`http://localhost:3001${u.avatar}`} alt="" className="h-8 w-8 rounded-full object-cover" /> : u.name?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-card-foreground">{u.name}</p>
                            {u.occupation && <p className="text-xs text-muted-foreground">{u.occupation}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">{u.email}</td>
                      <td className="px-5 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${ROLE_COLORS[u.role] || "bg-muted text-muted-foreground"}`}>{u.role}</span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.is_active ? "bg-emerald-500/10 text-emerald-600" : "bg-destructive/10 text-destructive"}`}>
                          {u.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1">
                          <button onClick={() => toggleActive(u.id, u.is_active)} disabled={processingId === u.id}
                            className={`p-1.5 rounded-lg transition-colors ${u.is_active ? "text-yellow-600 hover:bg-yellow-500/10" : "text-emerald-600 hover:bg-emerald-500/10"}`}
                            title={u.is_active ? "Deactivate" : "Activate"}>
                            {processingId === u.id ? <Loader2 className="h-4 w-4 animate-spin" /> : u.is_active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </button>
                          <button onClick={() => handleDelete(u.id, u.name)} disabled={processingId === u.id}
                            className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 transition-colors" title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
