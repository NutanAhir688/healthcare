import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { authService } from "@/services/healthService";

export type UserRole = "user" | "doctor" | "admin";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  specialty?: string;
  weight?: number;
  height?: number;
  gender?: string;
  date_of_birth?: string;
  occupation?: string;
  blood_group?: string;
  phone?: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  role: UserRole;
  userName: string;
  currentUser: CurrentUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: Record<string, any>) => Promise<void>;
  logout: () => void;
  updateUser: (user: CurrentUser) => void;
  setRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, restore from localStorage
  useEffect(() => {
    const stored = authService.getStoredUser();
    if (stored && authService.isAuthenticated()) {
      setCurrentUser(stored);
      // Refresh from API in background
      authService.getMe().then(user => {
        setCurrentUser(user);
        localStorage.setItem("user", JSON.stringify(user));
      }).catch(() => {
        // Token expired or invalid — clear
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
        setCurrentUser(null);
      }).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const { user } = await authService.login(email, password);
    setCurrentUser(user);
  };

  const register = async (payload: Record<string, any>) => {
    const { user } = await authService.register(payload);
    setCurrentUser(user);
  };

  const logout = () => {
    authService.logout();
    setCurrentUser(null);
  };

  const updateUser = (user: CurrentUser) => {
    setCurrentUser(user);
    localStorage.setItem("user", JSON.stringify(user));
  };

  const setRole = (role: UserRole) => {
    if (currentUser) setCurrentUser({ ...currentUser, role });
  };

  const isAuthenticated = !!currentUser && authService.isAuthenticated();
  const role: UserRole = currentUser?.role || "user";
  const userName = currentUser?.name || "User";

  return (
    <AuthContext.Provider value={{ isAuthenticated, role, userName, currentUser, loading, login, register, logout, updateUser, setRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

// Backward compat
export type DemoUser = CurrentUser;
