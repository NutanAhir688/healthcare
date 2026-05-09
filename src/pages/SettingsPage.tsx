import { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { authService, notificationService, doctorService } from "@/services/healthService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, User, Lock, Bell, Stethoscope, Camera, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export default function SettingsPage() {
  const { currentUser, updateUser } = useAuth();
  const [tab, setTab] = useState("profile");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState({
    name: currentUser?.name || "",
    phone: currentUser?.phone || "",
    gender: currentUser?.gender || "",
    date_of_birth: currentUser?.date_of_birth || "",
    height: currentUser?.height?.toString() || "",
    weight: currentUser?.weight?.toString() || "",
    blood_group: currentUser?.blood_group || "",
    occupation: currentUser?.occupation || "",
    bio: "",
    address: "",
  });

  const [passwords, setPasswords] = useState({ current: "", newPwd: "", confirm: "" });
  const [doctorProfile, setDoctorProfile] = useState({
    specialization: "", clinic_name: "", clinic_address: "",
    experience_years: "", bio: "", consultation_fee: "", license_number: "",
  });

  useEffect(() => {
    if (tab === "notifications") {
      setLoadingNotifs(true);
      notificationService.list()
        .then(data => setNotifications(data.notifications || []))
        .catch(() => {})
        .finally(() => setLoadingNotifs(false));
    }
    if (tab === "doctor-profile" && currentUser?.role === "doctor") {
      doctorService.getProfile().then(dp => {
        if (dp) setDoctorProfile({
          specialization: dp.specialization || "",
          clinic_name: dp.clinic_name || "",
          clinic_address: dp.clinic_address || "",
          experience_years: dp.experience_years?.toString() || "",
          bio: dp.bio || "",
          consultation_fee: dp.consultation_fee?.toString() || "",
          license_number: dp.license_number || "",
        });
      }).catch(() => {});
    }
  }, [tab]);

  const setP = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setProfile(p => ({ ...p, [k]: e.target.value }));

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await authService.updateProfile({
        ...profile,
        height: profile.height ? Number(profile.height) : undefined,
        weight: profile.weight ? Number(profile.weight) : undefined,
      });
      updateUser(updated);
      toast.success("Profile updated! ✅");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Update failed");
    } finally { setSaving(false); }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.newPwd !== passwords.confirm) { toast.error("Passwords don't match"); return; }
    if (passwords.newPwd.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    setSaving(true);
    try {
      await authService.updateProfile({ current_password: passwords.current, new_password: passwords.newPwd });
      toast.success("Password changed! 🔐");
      setPasswords({ current: "", newPwd: "", confirm: "" });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Password change failed");
    } finally { setSaving(false); }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Image must be < 5MB"); return; }
    setUploading(true);
    try {
      const result = await authService.uploadAvatar(file);
      const me = await authService.getMe();
      updateUser(me);
      toast.success("Avatar updated! 📸");
    } catch { toast.error("Upload failed"); }
    finally { setUploading(false); }
  };

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
      toast.success("All marked as read");
    } catch { toast.error("Failed"); }
  };

  const deleteNotif = async (id: string) => {
    try {
      await notificationService.remove(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch {}
  };

  const saveDoctorProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await doctorService.updateProfile({ ...doctorProfile, experience_years: Number(doctorProfile.experience_years), consultation_fee: Number(doctorProfile.consultation_fee) });
      toast.success("Doctor profile updated! 🩺");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Update failed");
    } finally { setSaving(false); }
  };

  const TABS = [
    { id: "profile", label: "Profile", icon: User },
    { id: "security", label: "Security", icon: Lock },
    { id: "notifications", label: "Notifications", icon: Bell },
    ...(currentUser?.role === "doctor" ? [{ id: "doctor-profile", label: "Doctor Profile", icon: Stethoscope }] : []),
  ];

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground">Manage your account, security and notifications</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-muted rounded-xl w-fit flex-wrap">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <t.icon className="h-4 w-4" />{t.label}
            </button>
          ))}
        </div>

        {/* Profile tab */}
        {tab === "profile" && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-6">
            {/* Avatar */}
            <div className="flex items-center gap-5">
              <div className="relative">
                <div className="h-20 w-20 rounded-full overflow-hidden bg-primary/10 flex items-center justify-center text-3xl">
                  {currentUser?.avatar ? (
                    <img src={`http://localhost:3001${currentUser.avatar}`} alt="Avatar" className="h-full w-full object-cover" />
                  ) : currentUser?.name?.charAt(0) || "U"}
                </div>
                <button onClick={() => fileRef.current?.click()}
                  className="absolute bottom-0 right-0 h-7 w-7 bg-primary text-white rounded-full flex items-center justify-center hover:bg-primary/90 transition-colors">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                </button>
                <input ref={fileRef} type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
              </div>
              <div>
                <p className="font-semibold text-foreground text-lg">{currentUser?.name}</p>
                <p className="text-sm text-muted-foreground">{currentUser?.email}</p>
                <p className="text-xs text-muted-foreground capitalize mt-0.5">{currentUser?.role}</p>
              </div>
            </div>

            <form onSubmit={saveProfile} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Full Name</Label>
                  <Input value={profile.name} onChange={setP("name")} placeholder="Your name" />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input value={profile.phone} onChange={setP("phone")} placeholder="+91 9876543210" />
                </div>
                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <select value={profile.gender} onChange={setP("gender")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                    <option value="">Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Date of Birth</Label>
                  <Input type="date" value={profile.date_of_birth} onChange={setP("date_of_birth")} />
                </div>
                <div className="space-y-1.5">
                  <Label>Height (cm)</Label>
                  <Input type="number" value={profile.height} onChange={setP("height")} placeholder="165" />
                </div>
                <div className="space-y-1.5">
                  <Label>Weight (kg)</Label>
                  <Input type="number" value={profile.weight} onChange={setP("weight")} placeholder="65" />
                </div>
                <div className="space-y-1.5">
                  <Label>Blood Group</Label>
                  <select value={profile.blood_group} onChange={setP("blood_group")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                    <option value="">Select</option>
                    {BLOOD_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Occupation</Label>
                  <Input value={profile.occupation} onChange={setP("occupation")} placeholder="e.g. Software Engineer" />
                </div>
              </div>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Save Profile
              </Button>
            </form>
          </div>
        )}

        {/* Security tab */}
        {tab === "security" && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-semibold text-lg text-card-foreground mb-5 flex items-center gap-2"><Lock className="h-5 w-5 text-primary" /> Change Password</h2>
            <form onSubmit={savePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Current Password</Label>
                <Input type="password" value={passwords.current} onChange={e => setPasswords(p => ({ ...p, current: e.target.value }))} placeholder="Current password" required />
              </div>
              <div className="space-y-1.5">
                <Label>New Password</Label>
                <Input type="password" value={passwords.newPwd} onChange={e => setPasswords(p => ({ ...p, newPwd: e.target.value }))} placeholder="Min 8 characters" required />
              </div>
              <div className="space-y-1.5">
                <Label>Confirm New Password</Label>
                <Input type="password" value={passwords.confirm} onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} placeholder="Repeat new password" required />
              </div>
              {passwords.newPwd && passwords.confirm && passwords.newPwd !== passwords.confirm && (
                <div className="flex items-center gap-2 text-destructive text-sm"><AlertCircle className="h-4 w-4" /> Passwords don't match</div>
              )}
              <Button type="submit" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} Update Password
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-border">
              <h3 className="font-medium text-foreground mb-2">Account Info</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Email</span><span className="font-medium">{currentUser?.email}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Role</span><span className="font-medium capitalize">{currentUser?.role}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Account Status</span><span className="text-emerald-500 font-medium">Active ✅</span></div>
              </div>
            </div>
          </div>
        )}

        {/* Notifications tab */}
        {tab === "notifications" && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-lg text-card-foreground flex items-center gap-2"><Bell className="h-5 w-5 text-primary" /> Notifications</h2>
              {notifications.some(n => !n.is_read) && (
                <Button size="sm" variant="outline" onClick={markAllRead}>Mark all read</Button>
              )}
            </div>
            {loadingNotifs ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Bell className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p>No notifications yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {notifications.map(n => (
                  <div key={n.id} className={`flex items-start gap-3 p-4 rounded-xl border transition-colors ${n.is_read ? "border-border bg-muted/10" : "border-primary/20 bg-primary/5"}`}>
                    <div className={`h-2 w-2 rounded-full flex-shrink-0 mt-2 ${n.is_read ? "bg-muted-foreground/30" : "bg-primary"}`} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-card-foreground text-sm">{n.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                      <p className="text-xs text-muted-foreground/60 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                    </div>
                    <button onClick={() => deleteNotif(n.id)} className="text-muted-foreground hover:text-destructive transition-colors text-xs">×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Doctor profile tab */}
        {tab === "doctor-profile" && currentUser?.role === "doctor" && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-semibold text-lg text-card-foreground mb-5 flex items-center gap-2"><Stethoscope className="h-5 w-5 text-primary" /> Doctor Profile</h2>
            <form onSubmit={saveDoctorProfile} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Specialization</Label>
                  <Input value={doctorProfile.specialization} onChange={e => setDoctorProfile(p => ({ ...p, specialization: e.target.value }))} placeholder="e.g. Cardiologist" />
                </div>
                <div className="space-y-1.5">
                  <Label>License Number</Label>
                  <Input value={doctorProfile.license_number} onChange={e => setDoctorProfile(p => ({ ...p, license_number: e.target.value }))} placeholder="MCI License" />
                </div>
                <div className="space-y-1.5">
                  <Label>Clinic Name</Label>
                  <Input value={doctorProfile.clinic_name} onChange={e => setDoctorProfile(p => ({ ...p, clinic_name: e.target.value }))} placeholder="Your clinic" />
                </div>
                <div className="space-y-1.5">
                  <Label>Clinic Address</Label>
                  <Input value={doctorProfile.clinic_address} onChange={e => setDoctorProfile(p => ({ ...p, clinic_address: e.target.value }))} placeholder="Mumbai, Maharashtra" />
                </div>
                <div className="space-y-1.5">
                  <Label>Experience (years)</Label>
                  <Input type="number" value={doctorProfile.experience_years} onChange={e => setDoctorProfile(p => ({ ...p, experience_years: e.target.value }))} placeholder="10" />
                </div>
                <div className="space-y-1.5">
                  <Label>Consultation Fee (₹)</Label>
                  <Input type="number" value={doctorProfile.consultation_fee} onChange={e => setDoctorProfile(p => ({ ...p, consultation_fee: e.target.value }))} placeholder="500" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Professional Bio</Label>
                  <Input value={doctorProfile.bio} onChange={e => setDoctorProfile(p => ({ ...p, bio: e.target.value }))} placeholder="Brief professional summary…" />
                </div>
              </div>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Save Doctor Profile
              </Button>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
