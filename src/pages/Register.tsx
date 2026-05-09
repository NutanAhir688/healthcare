import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Heart, Loader2, AlertCircle, ChevronDown } from "lucide-react";
import { toast } from "sonner";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "", email: "", password: "", confirm: "",
    role: "user", gender: "", height: "", weight: "",
    date_of_birth: "", occupation: "", blood_group: "",
  });

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) { setError("Passwords do not match"); return; }
    if (form.password.length < 8) { setError("Password must be at least 8 characters"); return; }
    setError(""); setLoading(true);
    try {
      await register({
        name: form.name, email: form.email, password: form.password,
        role: form.role, gender: form.gender || undefined,
        height: form.height ? Number(form.height) : undefined,
        weight: form.weight ? Number(form.weight) : undefined,
        date_of_birth: form.date_of_birth || undefined,
        occupation: form.occupation || undefined,
      });
      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      if (stored.role === "doctor") navigate("/doctor/dashboard");
      else navigate("/dashboard");
      toast.success("Account created! Welcome to HealthTrack 🎉");
    } catch (err: any) {
      setError(err?.response?.data?.error || "Registration failed.");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="w-full max-w-2xl space-y-8">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Heart className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold">HealthTrack</span>
          </div>
          <h1 className="text-3xl font-bold text-foreground">Create your account</h1>
          <p className="text-muted-foreground mt-2">Start your health journey today</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 bg-card border border-border rounded-2xl p-8 shadow-card">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />{error}
            </div>
          )}

          {/* Role selection */}
          <div className="space-y-1.5">
            <Label>I am a</Label>
            <div className="grid grid-cols-2 gap-2">
              {[["user", "Patient 🏥"], ["doctor", "Doctor 🩺"]].map(([val, label]) => (
                <button key={val} type="button" onClick={() => setForm(p => ({ ...p, role: val }))}
                  className={`py-3 rounded-lg border text-sm font-medium transition-all ${form.role === val ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/30 hover:border-primary/40"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Full Name *</Label>
              <Input value={form.name} onChange={set("name")} placeholder="Your name" required />
            </div>
            <div className="space-y-1.5">
              <Label>Email *</Label>
              <Input type="email" value={form.email} onChange={set("email")} placeholder="you@example.com" required />
            </div>
            <div className="space-y-1.5">
              <Label>Password *</Label>
              <Input type="password" value={form.password} onChange={set("password")} placeholder="Min 8 chars" required />
            </div>
            <div className="space-y-1.5">
              <Label>Confirm Password *</Label>
              <Input type="password" value={form.confirm} onChange={set("confirm")} placeholder="Repeat password" required />
            </div>
            <div className="space-y-1.5">
              <Label>Gender</Label>
              <select value={form.gender} onChange={set("gender")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Date of Birth</Label>
              <Input type="date" value={form.date_of_birth} onChange={set("date_of_birth")} />
            </div>
            <div className="space-y-1.5">
              <Label>Height (cm)</Label>
              <Input type="number" value={form.height} onChange={set("height")} placeholder="165" min="100" max="250" />
            </div>
            <div className="space-y-1.5">
              <Label>Weight (kg)</Label>
              <Input type="number" value={form.weight} onChange={set("weight")} placeholder="65" min="20" max="300" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Occupation</Label>
              <Input value={form.occupation} onChange={set("occupation")} placeholder="e.g. Software Engineer, Teacher…" />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Creating account…</> : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="text-primary hover:underline font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
