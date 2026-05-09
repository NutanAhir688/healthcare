import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Heart, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const QUICK_LOGINS = [
    { label: "Patient", email: "priya.sharma@healthtrack.com", password: "Patient@123" },
    { label: "Doctor", email: "dr.kapoor@healthtrack.com", password: "Doctor@123" },
    { label: "Admin", email: "admin@healthtrack.com", password: "Admin@2026" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await login(email, password);
      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      if (stored.role === "doctor") navigate("/doctor/dashboard");
      else if (stored.role === "admin") navigate("/admin/dashboard");
      else navigate("/dashboard");
      toast.success(`Welcome back, ${stored.name}!`);
    } catch (err: any) {
      const msg = err?.response?.data?.error || "Login failed. Please check your credentials.";
      setError(msg);
    } finally { setLoading(false); }
  };

  const quickLogin = async (e: string, p: string) => {
    setEmail(e); setPassword(p);
    setLoading(true); setError("");
    try {
      await login(e, p);
      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      if (stored.role === "doctor") navigate("/doctor/dashboard");
      else if (stored.role === "admin") navigate("/admin/dashboard");
      else navigate("/dashboard");
      toast.success(`Welcome back, ${stored.name}!`);
    } catch (err: any) {
      setError(err?.response?.data?.error || "Login failed.");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-gradient-to-br from-primary/90 to-chart-1/80 p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center">
            <Heart className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-bold">HealthTrack</span>
        </div>
        <div>
          <h2 className="text-4xl font-bold mb-4">Your health,<br />your story</h2>
          <p className="text-white/80 text-lg">Track vitals, nutrition, sleep, activity and connect with doctors — all in one place.</p>
        </div>
        <div className="space-y-3">
          {[{ v: "10K+", l: "Active Users" }, { v: "500+", l: "Verified Doctors" }, { v: "99.9%", l: "Uptime" }].map(s => (
            <div key={s.l} className="flex items-center gap-4">
              <span className="text-2xl font-bold">{s.v}</span>
              <span className="text-white/70">{s.l}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <div className="lg:hidden flex items-center justify-center gap-2 mb-6">
              <Heart className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold">HealthTrack</span>
            </div>
            <h1 className="text-3xl font-bold text-foreground">Sign in</h1>
            <p className="text-muted-foreground mt-2">Enter your credentials to continue</p>
          </div>

          {/* Quick logins */}
          <div className="grid grid-cols-3 gap-2">
            {QUICK_LOGINS.map(q => (
              <button key={q.label} onClick={() => quickLogin(q.email, q.password)}
                className="text-xs py-2 px-3 rounded-lg border border-border bg-muted/50 hover:bg-primary/10 hover:border-primary/40 transition-all font-medium">
                {q.label}
              </button>
            ))}
          </div>
          <div className="relative">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center text-xs text-muted-foreground"><span className="bg-background px-2">or enter manually</span></div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />{error}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input id="password" type={showPwd ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required className="pr-10" />
                <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Signing in…</> : "Sign in"}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/register" className="text-primary hover:underline font-medium">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
