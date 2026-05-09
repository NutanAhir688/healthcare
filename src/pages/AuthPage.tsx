import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import { toast } from "sonner";

type AuthTab = "signup" | "signin";

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState<AuthTab>("signup");
  const { login } = useAuth();
  const navigate = useNavigate();

  // Sign Up state
  const [signUpData, setSignUpData] = useState({ name: "", email: "", password: "" });
  const [signUpRole, setSignUpRole] = useState<"user" | "doctor">("user");

  // Sign In state
  const [signInData, setSignInData] = useState({ email: "", password: "" });
  const [signInRole, setSignInRole] = useState<UserRole>("user");

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signUpData.name || !signUpData.email || !signUpData.password) {
      toast.error("Please fill all fields");
      return;
    }
    login(signUpRole as UserRole);
    toast.success("Account created successfully!");
    navigate(signUpRole === "doctor" ? "/doctor/dashboard" : "/dashboard");
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signInData.email || !signInData.password) {
      toast.error("Please fill all fields");
      return;
    }
    login(signInRole);
    toast.success("Logged in successfully!");
    navigate(
      signInRole === "admin"
        ? "/admin/dashboard"
        : signInRole === "doctor"
        ? "/doctor/dashboard"
        : "/dashboard"
    );
  };

  return (
    <div className="auth-page">
      {/* Left Panel */}
      <div className="auth-left">
        <div className="auth-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z"
              fill="white"
            />
          </svg>
          <span>My Discounted Labs</span>
        </div>

        <div className="auth-left-content">
          <div className="auth-illustration">
            {/* Doctor silhouette/illustration using CSS shapes */}
            <div className="doctor-figure">
              <div className="doctor-coat"></div>
              <div className="doctor-stethoscope"></div>
              <div className="deco-shape deco-pink"></div>
              <div className="deco-shape deco-yellow"></div>
              <div className="deco-shape deco-teal"></div>
              <div className="heart-deco">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z"
                    fill="rgba(255,255,255,0.3)"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-left-footer">
          <span>Copyright © 2026. My Discounted Labs. All rights reserved</span>
        </div>
      </div>

      {/* Right Panel */}
      <div className="auth-right">
        <div className="auth-form-container">
          {/* Tabs */}
          <div className="auth-tabs">
            <button
              className={`auth-tab ${activeTab === "signup" ? "active" : ""}`}
              onClick={() => setActiveTab("signup")}
            >
              Sign Up
            </button>
            <button
              className={`auth-tab ${activeTab === "signin" ? "active" : ""}`}
              onClick={() => setActiveTab("signin")}
            >
              Sign In
            </button>
          </div>

          {/* Sign Up Form */}
          {activeTab === "signup" && (
            <form onSubmit={handleSignUp} className="auth-form">
              <div className="auth-field">
                <label className="auth-label">Full Name</label>
                <input
                  type="text"
                  className="auth-input"
                  placeholder="Altrayo"
                  value={signUpData.name}
                  onChange={(e) => setSignUpData((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="auth-field">
                <label className="auth-label">Email</label>
                <input
                  type="email"
                  className="auth-input"
                  placeholder="Altrayo@email.com"
                  value={signUpData.email}
                  onChange={(e) => setSignUpData((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div className="auth-field">
                <label className="auth-label">Password</label>
                <input
                  type="password"
                  className="auth-input"
                  placeholder="••••••••"
                  value={signUpData.password}
                  onChange={(e) => setSignUpData((p) => ({ ...p, password: e.target.value }))}
                />
              </div>

              {/* Role toggle */}
              <div className="auth-role-toggle">
                <button
                  type="button"
                  className={`role-btn ${signUpRole === "user" ? "active" : ""}`}
                  onClick={() => setSignUpRole("user")}
                >
                  Patient
                </button>
                <button
                  type="button"
                  className={`role-btn ${signUpRole === "doctor" ? "active" : ""}`}
                  onClick={() => setSignUpRole("doctor")}
                >
                  Doctor
                </button>
              </div>

              <button type="submit" className="auth-submit-btn">
                Sign Up
              </button>

              <p className="auth-switch-link">
                <button type="button" onClick={() => setActiveTab("signin")}>
                  I have an Account ?
                </button>
              </p>
            </form>
          )}

          {/* Sign In Form */}
          {activeTab === "signin" && (
            <form onSubmit={handleSignIn} className="auth-form">
              <div className="auth-field">
                <label className="auth-label">Email</label>
                <input
                  type="email"
                  className="auth-input"
                  placeholder="you@example.com"
                  value={signInData.email}
                  onChange={(e) => setSignInData((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div className="auth-field">
                <label className="auth-label">Password</label>
                <input
                  type="password"
                  className="auth-input"
                  placeholder="••••••••"
                  value={signInData.password}
                  onChange={(e) => setSignInData((p) => ({ ...p, password: e.target.value }))}
                />
              </div>

              {/* Role toggle */}
              <div className="auth-role-toggle">
                {(["user", "doctor", "admin"] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`role-btn ${signInRole === r ? "active" : ""}`}
                    onClick={() => setSignInRole(r)}
                  >
                    {r === "user" ? "Patient" : r.charAt(0).toUpperCase() + r.slice(1)}
                  </button>
                ))}
              </div>

              <button type="submit" className="auth-submit-btn">
                Sign In
              </button>

              <p className="auth-switch-link">
                <button type="button" onClick={() => setActiveTab("signup")}>
                  Create an Account ?
                </button>
              </p>
            </form>
          )}
        </div>

        {/* Social icons */}
        <div className="auth-social">
          <a href="#" className="social-icon" aria-label="LinkedIn">
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
              <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z" />
              <circle cx="4" cy="4" r="2" />
            </svg>
          </a>
          <a href="#" className="social-icon" aria-label="Instagram">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
          </a>
          <a href="#" className="social-icon" aria-label="Facebook">
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
              <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />
            </svg>
          </a>
          <a href="#" className="social-icon" aria-label="Twitter">
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
              <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" />
            </svg>
          </a>
          <a href="#" className="social-icon" aria-label="Pinterest">
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
              <path d="M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 01.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" />
            </svg>
          </a>
        </div>

        {/* Footer info */}
        <div className="auth-footer-info">
          <div className="footer-phone">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
              <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 11a19.79 19.79 0 01-3.07-8.67A2 2 0 012 .18h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.09 7.91A16 16 0 0013 14.85l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
            </svg>
            <span>90992'67</span>
          </div>
          <div className="footer-email">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            <span>info@mydiscountedlabs.in</span>
          </div>
        </div>
      </div>
    </div>
  );
}
