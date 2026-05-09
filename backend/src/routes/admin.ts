import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest, requireRole } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

// GET /api/admin/stats
router.get("/stats", authenticate, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const [totalUsers, totalDoctors, activeUsers, pendingDoctors, totalConnections, totalAppointments, totalReports, newUsersToday] = await Promise.all([
      db.get("SELECT COUNT(*) as c FROM users WHERE role = 'user'") as any,
      db.get("SELECT COUNT(*) as c FROM users WHERE role = 'doctor'") as any,
      db.get("SELECT COUNT(*) as c FROM users WHERE is_active = 1") as any,
      db.get("SELECT COUNT(*) as c FROM doctor_profiles WHERE is_approved = 0") as any,
      db.get("SELECT COUNT(*) as c FROM patient_doctor_connections WHERE status = 'active'") as any,
      db.get("SELECT COUNT(*) as c FROM appointments") as any,
      db.get("SELECT COUNT(*) as c FROM medical_reports") as any,
      db.get("SELECT COUNT(*) as c FROM users WHERE date(created_at) = date('now')") as any,
    ]);
    return res.json({ totalUsers: totalUsers.c, totalDoctors: totalDoctors.c, activeUsers: activeUsers.c, pendingDoctors: pendingDoctors.c, totalConnections: totalConnections.c, totalAppointments: totalAppointments.c, totalReports: totalReports.c, newUsersToday: newUsersToday.c });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/admin/users
router.get("/users", authenticate, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const { q, role, is_active, limit = 50, offset = 0 } = req.query;
    const db = await getDb();
    let query = "SELECT id, name, email, role, avatar, is_active, gender, occupation, phone, created_at FROM users WHERE 1=1";
    const params: any[] = [];
    if (q) { query += " AND (name LIKE ? OR email LIKE ?)"; params.push(`%${q}%`, `%${q}%`); }
    if (role) { query += " AND role = ?"; params.push(role); }
    if (is_active !== undefined) { query += " AND is_active = ?"; params.push(Number(is_active)); }
    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"; params.push(Number(limit), Number(offset));
    const users = await db.all(query, ...params);
    const { c: total } = await db.get("SELECT COUNT(*) as c FROM users") as any;
    return res.json({ users, total });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// PATCH /api/admin/users/:id
router.patch("/users/:id", authenticate, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const { is_active, role, name } = req.body;
    const user = await db.get("SELECT id FROM users WHERE id = ?", req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    if (is_active !== undefined) await db.run("UPDATE users SET is_active = ? WHERE id = ?", is_active ? 1 : 0, req.params.id);
    if (role) await db.run("UPDATE users SET role = ? WHERE id = ?", role, req.params.id);
    if (name) await db.run("UPDATE users SET name = ? WHERE id = ?", name, req.params.id);
    return res.json(await db.get("SELECT id, name, email, role, is_active, occupation, phone FROM users WHERE id = ?", req.params.id));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// DELETE /api/admin/users/:id
router.delete("/users/:id", authenticate, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    await db.run("DELETE FROM users WHERE id = ?", req.params.id);
    return res.json({ message: "User deleted" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/admin/doctors
router.get("/doctors", authenticate, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const doctors = await db.all(`SELECT u.id, u.name, u.email, u.is_active, u.phone, u.created_at, dp.specialization, dp.clinic_name, dp.license_number, dp.is_approved, dp.is_verified, dp.rating, dp.total_patients, dp.experience_years, dp.consultation_fee FROM users u LEFT JOIN doctor_profiles dp ON u.id = dp.user_id WHERE u.role = 'doctor' ORDER BY u.created_at DESC`);
    return res.json(doctors);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/admin/doctors/:id/approve
router.post("/doctors/:id/approve", authenticate, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    await db.run("UPDATE doctor_profiles SET is_approved = 1, is_verified = 1 WHERE user_id = ?", req.params.id);
    const doc = await db.get("SELECT name FROM users WHERE id = ?", req.params.id) as any;
    await db.run("INSERT INTO notifications (id, user_id, title, message, type) VALUES (?,?,?,?,?)", uuid(), req.params.id, "Account Approved", `Congratulations Dr. ${doc?.name}! Your account has been approved. You can now accept patients.`, "success");
    return res.json({ message: "Doctor approved" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/admin/doctors/:id/reject
router.post("/doctors/:id/reject", authenticate, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    await db.run("UPDATE doctor_profiles SET is_approved = 0, is_verified = 0 WHERE user_id = ?", req.params.id);
    await db.run("INSERT INTO notifications (id, user_id, title, message, type) VALUES (?,?,?,?,?)", uuid(), req.params.id, "Account Rejected", "Your doctor registration has been rejected. Please contact support for details.", "warning");
    return res.json({ message: "Doctor rejected" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/admin/feature-toggles
router.get("/feature-toggles", authenticate, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    return res.json(await db.all("SELECT * FROM feature_toggles ORDER BY name"));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// PATCH /api/admin/feature-toggles/:id
router.patch("/feature-toggles/:id", authenticate, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    await db.run("UPDATE feature_toggles SET is_enabled = ?, updated_at = datetime('now') WHERE id = ?", req.body.is_enabled ? 1 : 0, req.params.id);
    return res.json(await db.get("SELECT * FROM feature_toggles WHERE id = ?", req.params.id));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/admin/features/public — no auth needed, for frontend gating
router.get("/features/public", async (req, res) => {
  try {
    const db = await getDb();
    const features = await db.all("SELECT name, is_enabled FROM feature_toggles") as any[];
    const map: Record<string, boolean> = {};
    features.forEach(f => { map[f.name] = f.is_enabled === 1; });
    return res.json(map);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/admin/system-stats
router.get("/system-stats", authenticate, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const [activityByType, topDoctors, recentUsers] = await Promise.all([
      db.all("SELECT type, COUNT(*) as count FROM activities GROUP BY type ORDER BY count DESC"),
      db.all("SELECT u.name, dp.total_patients, dp.rating, dp.specialization FROM users u JOIN doctor_profiles dp ON u.id = dp.user_id ORDER BY dp.total_patients DESC LIMIT 5"),
      db.all("SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 10"),
    ]);
    return res.json({ activityByType, topDoctors, recentUsers });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
