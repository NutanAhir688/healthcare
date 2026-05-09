import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import UserDashboard from "./pages/UserDashboard";
import ActivityPage from "./pages/ActivityPage";
import NutritionPage from "./pages/NutritionPage";
import SleepPage from "./pages/SleepPage";
import VitalsPage from "./pages/VitalsPage";
import GoalsPage from "./pages/GoalsPage";
import ReportsPage from "./pages/ReportsPage";
import MedicalReportsPage from "./pages/MedicalReportsPage";
import DoctorSearchPage from "./pages/DoctorSearchPage";
import DoctorConnectionsPage from "./pages/DoctorConnectionsPage";
import AppointmentsPage from "./pages/AppointmentsPage";
import AISuggestionsPage from "./pages/AISuggestionsPage";
import DoctorDashboard from "./pages/DoctorDashboard";
import DoctorRequestsPage from "./pages/DoctorRequestsPage";
import DoctorPatientsPage from "./pages/DoctorPatientsPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsersPage from "./pages/AdminUsersPage";
import AdminDoctorsPage from "./pages/AdminDoctorsPage";
import AdminFeaturesPage from "./pages/AdminFeaturesPage";
import AdminContentPage from "./pages/AdminContentPage";
import AdminSystemPage from "./pages/AdminSystemPage";
import SettingsPage from "./pages/SettingsPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<UserDashboard />} />
            <Route path="/activity" element={<ActivityPage />} />
            <Route path="/nutrition" element={<NutritionPage />} />
            <Route path="/sleep" element={<SleepPage />} />
            <Route path="/vitals" element={<VitalsPage />} />
            <Route path="/goals" element={<GoalsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/medical-reports" element={<MedicalReportsPage />} />
            <Route path="/ai-suggestions" element={<AISuggestionsPage />} />
            <Route path="/doctor/search" element={<DoctorSearchPage />} />
            <Route path="/doctor/connections" element={<DoctorConnectionsPage />} />
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
            <Route path="/doctor/requests" element={<DoctorRequestsPage />} />
            <Route path="/doctor/patients" element={<DoctorPatientsPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/doctors" element={<AdminDoctorsPage />} />
            <Route path="/admin/features" element={<AdminFeaturesPage />} />
            <Route path="/admin/content" element={<AdminContentPage />} />
            <Route path="/admin/system" element={<AdminSystemPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
