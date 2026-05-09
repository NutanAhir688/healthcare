import { Link } from "react-router-dom";
import { Heart, Activity, Utensils, Moon, Target, Shield, ArrowRight, BarChart3, Users, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const features = [
  { icon: Activity, title: "Activity Tracking", desc: "Log workouts, steps, and calories burned with smart analytics" },
  { icon: Utensils, title: "Nutrition Management", desc: "Track meals, macros, water intake and meal plans" },
  { icon: Moon, title: "Sleep Analysis", desc: "Monitor sleep patterns, quality scores and insights" },
  { icon: Heart, title: "Vital Signs", desc: "Record BP, heart rate, glucose, SpO₂ and more" },
  { icon: Target, title: "Goal Setting", desc: "Set health goals with progress tracking and achievements" },
  { icon: BarChart3, title: "Analytics & Reports", desc: "Beautiful charts and exportable health reports" },
];

const roles = [
  { icon: Users, title: "For Patients", desc: "Track your health journey with powerful tools and insights", color: "bg-primary/10 text-primary" },
  { icon: Stethoscope, title: "For Doctors", desc: "Monitor patients, analyze trends, and generate clinical reports", color: "bg-info/10 text-info" },
  { icon: Shield, title: "For Admins", desc: "Full platform control with user management and system analytics", color: "bg-accent/10 text-accent" },
];

export default function Landing() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <header className="sticky top-0 z-50 glass border-b border-border/50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl gradient-primary flex items-center justify-center">
              <Heart className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-xl text-foreground">HealthTrack</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link to="/register">
              <Button size="sm" className="gradient-primary text-primary-foreground border-0">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero opacity-[0.03]" />
        <div className="max-w-7xl mx-auto px-6 py-24 lg:py-32">
          <div className="max-w-3xl mx-auto text-center space-y-6 animate-fade-in">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
              <Heart className="h-4 w-4" /> Your Health, Your Data, Your Control
            </div>
            <h1 className="text-4xl lg:text-6xl font-display font-extrabold text-foreground leading-tight">
              Take Charge of Your
              <span className="block bg-gradient-to-r from-teal-500 to-cyan-500 bg-clip-text text-transparent">Health Journey</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Track activity, nutrition, sleep, and vitals in one place. Connect with doctors, set goals, and get actionable health insights — all securely.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <Link to="/register">
                <Button size="lg" className="gradient-primary text-primary-foreground border-0 px-8 text-base">
                  Start Free <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg" className="px-8 text-base">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Role Cards */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-display font-bold text-foreground">Built for Everyone</h2>
            <p className="text-muted-foreground mt-2">Three powerful roles, one unified platform</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {roles.map((r, i) => (
              <div key={i} className="rounded-2xl border border-border bg-card p-8 shadow-card hover:shadow-card-hover transition-all animate-fade-in" style={{ animationDelay: `${i * 100}ms` }}>
                <div className={`inline-flex items-center justify-center h-12 w-12 rounded-xl ${r.color} mb-4`}>
                  <r.icon className="h-6 w-6" />
                </div>
                <h3 className="font-display font-bold text-lg text-card-foreground mb-2">{r.title}</h3>
                <p className="text-sm text-muted-foreground">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-display font-bold text-foreground">Comprehensive Health Tracking</h2>
            <p className="text-muted-foreground mt-2">Everything you need to monitor and improve your health</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="group rounded-2xl border border-border bg-card p-6 shadow-card hover:shadow-card-hover hover:border-primary/30 transition-all animate-fade-in" style={{ animationDelay: `${i * 80}ms` }}>
                <div className="inline-flex items-center justify-center h-10 w-10 rounded-lg bg-primary/10 text-primary mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display font-semibold text-card-foreground mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Demo Access */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-display font-bold text-foreground mb-3">Try the Demo</h2>
          <p className="text-muted-foreground mb-8">Explore different role dashboards instantly</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/dashboard">
              <Button size="lg" className="gradient-primary text-primary-foreground border-0" onClick={() => login("user")}>
                <Users className="mr-2 h-4 w-4" /> User Dashboard
              </Button>
            </Link>
            <Link to="/doctor/dashboard">
              <Button size="lg" variant="outline" onClick={() => login("doctor")}>
                <Stethoscope className="mr-2 h-4 w-4" /> Doctor Dashboard
              </Button>
            </Link>
            <Link to="/admin/dashboard">
              <Button size="lg" variant="outline" onClick={() => login("admin")}>
                <Shield className="mr-2 h-4 w-4" /> Admin Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-muted-foreground">HealthTrack © 2026</span>
          </div>
          <p className="text-xs text-muted-foreground">HIPAA-aligned • GDPR Compliant • Secure Health Data</p>
        </div>
      </footer>
    </div>
  );
}
