import api from "./api";

export interface LoginResponse {
  user: any;
  accessToken: string;
  refreshToken: string;
}

export const authService = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("refreshToken", data.refreshToken);
    localStorage.setItem("user", JSON.stringify(data.user));
    return data;
  },

  async register(payload: Record<string, any>): Promise<LoginResponse> {
    const { data } = await api.post("/auth/register", payload);
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("refreshToken", data.refreshToken);
    localStorage.setItem("user", JSON.stringify(data.user));
    return data;
  },

  async logout() {
    const refreshToken = localStorage.getItem("refreshToken");
    try { await api.post("/auth/logout", { refreshToken }); } catch {}
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
  },

  async getMe() {
    const { data } = await api.get("/users/me");
    return data;
  },

  async updateProfile(payload: Record<string, any>) {
    const { data } = await api.put("/users/me", payload);
    localStorage.setItem("user", JSON.stringify(data));
    return data;
  },

  async uploadAvatar(file: File) {
    const form = new FormData();
    form.append("avatar", file);
    const { data } = await api.post("/users/me/avatar", form, { headers: { "Content-Type": "multipart/form-data" } });
    return data;
  },

  getStoredUser() {
    try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
  },

  isAuthenticated() {
    return !!localStorage.getItem("accessToken");
  },
};

// ── Health Data Services ────────────────────────────────────────────────
export const dashboardService = {
  async getSummary() { const { data } = await api.get("/dashboard/summary"); return data; },
  async getDoctorSummary() { const { data } = await api.get("/dashboard/doctor-summary"); return data; },
  async getSteps(date?: string) { const { data } = await api.get("/dashboard/steps", { params: { date } }); return data; },
  async saveSteps(payload: Record<string, any>) { const { data } = await api.post("/dashboard/steps", payload); return data; },
};

export const activityService = {
  async list(params?: Record<string, any>) { const { data } = await api.get("/activities", { params }); return data; },
  async create(payload: Record<string, any>) { const { data } = await api.post("/activities", payload); return data; },
  async update(id: string, payload: Record<string, any>) { const { data } = await api.put(`/activities/${id}`, payload); return data; },
  async remove(id: string) { await api.delete(`/activities/${id}`); },
  async stats(params?: Record<string, any>) { const { data } = await api.get("/activities/stats/summary", { params }); return data; },
};

export const mealService = {
  async list(params?: Record<string, any>) { const { data } = await api.get("/meals", { params }); return data; },
  async dailySummary(date?: string) { const { data } = await api.get("/meals/daily-summary", { params: { date } }); return data; },
  async create(payload: Record<string, any>) { const { data } = await api.post("/meals", payload); return data; },
  async update(id: string, payload: Record<string, any>) { const { data } = await api.put(`/meals/${id}`, payload); return data; },
  async remove(id: string) { await api.delete(`/meals/${id}`); },
  async searchFood(q: string) { const { data } = await api.get("/meals/food-search", { params: { q } }); return data; },
};

export const waterService = {
  async get(date?: string) { const { data } = await api.get("/water", { params: { date } }); return data; },
  async add(amount_ml: number, date?: string) { const { data } = await api.post("/water", { amount_ml, date }); return data; },
  async remove(id: string) { await api.delete(`/water/${id}`); },
};

export const sleepService = {
  async list(params?: Record<string, any>) { const { data } = await api.get("/sleep", { params }); return data; },
  async create(payload: Record<string, any>) { const { data } = await api.post("/sleep", payload); return data; },
  async remove(id: string) { await api.delete(`/sleep/${id}`); },
};

export const vitalsService = {
  async list(params?: Record<string, any>) { const { data } = await api.get("/vitals", { params }); return data; },
  async create(payload: Record<string, any>) { const { data } = await api.post("/vitals", payload); return data; },
  async remove(id: string) { await api.delete(`/vitals/${id}`); },
  async getBMI() { const { data } = await api.get("/vitals/bmi/current"); return data; },
};

export const goalsService = {
  async list() { const { data } = await api.get("/goals"); return data; },
  async create(payload: Record<string, any>) { const { data } = await api.post("/goals", payload); return data; },
  async update(id: string, payload: Record<string, any>) { const { data } = await api.put(`/goals/${id}`, payload); return data; },
  async remove(id: string) { await api.delete(`/goals/${id}`); },
};

export const appointmentService = {
  async list() { const { data } = await api.get("/appointments"); return data; },
  async create(payload: Record<string, any>) { const { data } = await api.post("/appointments", payload); return data; },
  async updateStatus(id: string, status: string) { const { data } = await api.patch(`/appointments/${id}/status`, { status }); return data; },
  async remove(id: string) { await api.delete(`/appointments/${id}`); },
};

export const reportsService = {
  async list() { const { data } = await api.get("/reports"); return data; },
  async upload(formData: FormData) { const { data } = await api.post("/reports/upload", formData, { headers: { "Content-Type": "multipart/form-data" } }); return data; },
  async share(id: string, doctor_id: string) { const { data } = await api.post(`/reports/${id}/share`, { doctor_id }); return data; },
  async sharedWithMe() { const { data } = await api.get("/reports/shared-with-me"); return data; },
  async remove(id: string) { await api.delete(`/reports/${id}`); },
};

export const doctorService = {
  async search(params?: Record<string, any>) { const { data } = await api.get("/doctor/search", { params }); return data; },
  async sendRequest(doctor_id: string, message?: string) { const { data } = await api.post("/doctor/send-request", { doctor_id, message }); return data; },
  async myRequests() { const { data } = await api.get("/doctor/patient-requests"); return data; },
  // alias used in DoctorConnectionsPage
  async getMyRequests() { const { data } = await api.get("/doctor/patient-requests"); return data; },
  async connections() { const { data } = await api.get("/doctor/connections"); return data; },
  async disconnect(connectionId: string) { await api.delete(`/doctor/connections/${connectionId}`); },
  // Doctor-side
  async getRequests() { const { data } = await api.get("/doctor/requests"); return data; },
  async acceptRequest(id: string) { const { data } = await api.post(`/doctor/requests/${id}/accept`); return data; },
  async rejectRequest(id: string) { const { data } = await api.post(`/doctor/requests/${id}/reject`); return data; },
  async getPatients() { const { data } = await api.get("/doctor/patients"); return data; },
  async getPatientAnalytics(patientId: string, params?: Record<string, any>) { const { data } = await api.get(`/doctor/patients/${patientId}/analytics`, { params }); return data; },
  async getProfile() { const { data } = await api.get("/doctor/profile"); return data; },
  async updateProfile(payload: Record<string, any>) { const { data } = await api.put("/doctor/profile", payload); return data; },
};

export const aiService = {
  async getSuggestions() { const { data } = await api.get("/ai/suggestions"); return data; },
};

export const notificationService = {
  async list() { const { data } = await api.get("/notifications"); return data; },
  async markRead(id: string) { await api.patch(`/notifications/${id}/read`); },
  async markAllRead() { await api.patch("/notifications/read-all"); },
  async remove(id: string) { await api.delete(`/notifications/${id}`); },
};

export const chatService = {
  async getRooms() { const { data } = await api.get("/chat/rooms"); return data; },
  async getMessages(otherUserId: string) { const { data } = await api.get(`/chat/messages/${otherUserId}`); return data; },
  async sendMessage(payload: Record<string, any>) { const { data } = await api.post("/chat/messages", payload); return data; },
};

export const adminService = {
  async getStats() { const { data } = await api.get("/admin/stats"); return data; },
  async getUsers(params?: Record<string, any>) { const { data } = await api.get("/admin/users", { params }); return data; },
  async updateUser(id: string, payload: Record<string, any>) { const { data } = await api.patch(`/admin/users/${id}`, payload); return data; },
  async deleteUser(id: string) { await api.delete(`/admin/users/${id}`); },
  async getDoctors() { const { data } = await api.get("/admin/doctors"); return data; },
  async approveDoctor(id: string) { const { data } = await api.post(`/admin/doctors/${id}/approve`); return data; },
  async rejectDoctor(id: string) { const { data } = await api.post(`/admin/doctors/${id}/reject`); return data; },
  async getFeatureToggles() { const { data } = await api.get("/admin/feature-toggles"); return data; },
  async updateFeatureToggle(id: string, is_enabled: boolean) { const { data } = await api.patch(`/admin/feature-toggles/${id}`, { is_enabled }); return data; },
  async getSystemStats() { const { data } = await api.get("/admin/system-stats"); return data; },
};
