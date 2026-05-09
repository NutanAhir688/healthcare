import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest, requireRole } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

// GET /api/doctor/search
router.get("/search", authenticate, async (req: AuthRequest, res) => {
  try {
    const { q = "", specialization } = req.query;
    const db = await getDb();
    let query = `SELECT u.id, u.name, u.email, u.avatar, dp.specialization, dp.clinic_name, dp.clinic_address, dp.rating, dp.experience_years, dp.consultation_fee FROM users u JOIN doctor_profiles dp ON u.id = dp.user_id WHERE u.role = 'doctor' AND dp.is_approved = 1 AND u.is_active = 1`;
    const params: any[] = [];
    if (q) { query += " AND (u.name LIKE ? OR dp.specialization LIKE ? OR dp.clinic_name LIKE ?)"; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    if (specialization) { query += " AND dp.specialization = ?"; params.push(specialization); }
    return res.json(await db.all(query, ...params));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/doctor/send-request — patient sends connection request
router.post("/send-request", authenticate, requireRole("user"), async (req: AuthRequest, res) => {
  try {
    const { doctor_id, message } = req.body;
    if (!doctor_id) return res.status(400).json({ error: "doctor_id required" });
    const db = await getDb();
    const existing = await db.get("SELECT id FROM doctor_patient_requests WHERE patient_id = ? AND doctor_id = ? AND status = 'pending'", req.user!.id, doctor_id);
    if (existing) return res.status(409).json({ error: "Request already pending" });
    const alreadyConnected = await db.get("SELECT id FROM patient_doctor_connections WHERE patient_id = ? AND doctor_id = ? AND status = 'active'", req.user!.id, doctor_id);
    if (alreadyConnected) return res.status(409).json({ error: "Already connected" });
    const id = uuid();
    await db.run("INSERT INTO doctor_patient_requests (id, patient_id, doctor_id, message) VALUES (?,?,?,?)", id, req.user!.id, doctor_id, message || null);
    const patient = await db.get("SELECT name FROM users WHERE id = ?", req.user!.id) as any;
    await db.run("INSERT INTO notifications (id, user_id, title, message, type) VALUES (?,?,?,?,?)", uuid(), doctor_id, "New Patient Request", `${patient?.name || "A patient"} has sent you a connection request.`, "info");
    return res.status(201).json({ message: "Request sent" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/doctor/patient-requests — patient's own requests
router.get("/patient-requests", authenticate, requireRole("user"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const requests = await db.all(`SELECT r.*, u.name as doctor_name, u.email, u.avatar, dp.specialization FROM doctor_patient_requests r JOIN users u ON r.doctor_id = u.id LEFT JOIN doctor_profiles dp ON r.doctor_id = dp.user_id WHERE r.patient_id = ? ORDER BY r.created_at DESC`, req.user!.id);
    return res.json(requests);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/doctor/connections — patient or doctor connections
router.get("/connections", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    let rows: any[];
    if (req.user!.role === "user") {
      rows = await db.all(`SELECT c.*, u.name as doctor_name, u.email, u.avatar, dp.specialization, dp.clinic_name, dp.rating, dp.consultation_fee FROM patient_doctor_connections c JOIN users u ON c.doctor_id = u.id LEFT JOIN doctor_profiles dp ON c.doctor_id = dp.user_id WHERE c.patient_id = ? AND c.status = 'active'`, req.user!.id);
    } else {
      rows = await db.all(`SELECT c.*, u.name as patient_name, u.email, u.avatar FROM patient_doctor_connections c JOIN users u ON c.patient_id = u.id WHERE c.doctor_id = ? AND c.status = 'active'`, req.user!.id);
    }
    return res.json(rows);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// DELETE /api/doctor/connections/:id
router.delete("/connections/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    await db.run("UPDATE patient_doctor_connections SET status = 'disconnected' WHERE id = ?", req.params.id);
    return res.json({ message: "Disconnected" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/doctor/requests — pending incoming requests (doctor side)
router.get("/requests", authenticate, requireRole("doctor"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const requests = await db.all(`SELECT r.*, u.name as patient_name, u.email as patient_email, u.avatar as patient_avatar, u.gender, u.date_of_birth, u.occupation FROM doctor_patient_requests r JOIN users u ON r.patient_id = u.id WHERE r.doctor_id = ? ORDER BY r.created_at DESC`, req.user!.id);
    return res.json(requests);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/doctor/requests/:id/accept
router.post("/requests/:id/accept", authenticate, requireRole("doctor"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const request = await db.get("SELECT * FROM doctor_patient_requests WHERE id = ? AND doctor_id = ?", req.params.id, req.user!.id) as any;
    if (!request) return res.status(404).json({ error: "Request not found" });
    await db.run("UPDATE doctor_patient_requests SET status = 'accepted', updated_at = datetime('now') WHERE id = ?", req.params.id);
    const exists = await db.get("SELECT id FROM patient_doctor_connections WHERE patient_id = ? AND doctor_id = ?", request.patient_id, req.user!.id);
    if (!exists) {
      await db.run("INSERT INTO patient_doctor_connections (id, patient_id, doctor_id, status) VALUES (?,?,?,'active')", uuid(), request.patient_id, req.user!.id);
      await db.run("UPDATE doctor_profiles SET total_patients = total_patients + 1 WHERE user_id = ?", req.user!.id);
    }
    const doctor = await db.get("SELECT name FROM users WHERE id = ?", req.user!.id) as any;
    await db.run("INSERT INTO notifications (id, user_id, title, message, type) VALUES (?,?,?,?,?)", uuid(), request.patient_id, "Connection Accepted", `Dr. ${doctor?.name} has accepted your connection request.`, "success");
    return res.json({ message: "Accepted" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/doctor/requests/:id/reject
router.post("/requests/:id/reject", authenticate, requireRole("doctor"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const r = await db.run("UPDATE doctor_patient_requests SET status = 'rejected', updated_at = datetime('now') WHERE id = ? AND doctor_id = ?", req.params.id, req.user!.id);
    if (!r.changes) return res.status(404).json({ error: "Request not found" });
    return res.json({ message: "Rejected" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/doctor/patients
router.get("/patients", authenticate, requireRole("doctor"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const patients = await db.all(`SELECT c.id as connection_id, c.connected_at, c.status, u.id, u.name, u.email, u.avatar, u.gender, u.date_of_birth, u.weight, u.height, u.blood_group, u.occupation FROM patient_doctor_connections c JOIN users u ON c.patient_id = u.id WHERE c.doctor_id = ? AND c.status = 'active' ORDER BY c.connected_at DESC`, req.user!.id) as any[];

    const enriched = await Promise.all(patients.map(async (p) => {
      const latestVitals = await db.all("SELECT type, value1, value2, unit, date FROM vital_measurements WHERE user_id = ? ORDER BY date DESC, created_at DESC LIMIT 6", p.id);
      const activitiesLast7 = await db.get("SELECT COUNT(*) as count FROM activities WHERE user_id = ? AND date >= date('now', '-7 days')", p.id) as any;
      const sleepAvg = await db.get("SELECT AVG(duration_hours) as avg FROM sleep_logs WHERE user_id = ? AND date >= date('now', '-7 days')", p.id) as any;
      const lastAppointment = await db.get("SELECT date, time, status FROM appointments WHERE patient_id = ? AND doctor_id = ? ORDER BY date DESC LIMIT 1", p.id, req.user!.id) as any;
      return { ...p, latest_vitals: latestVitals, activities_last_7_days: activitiesLast7?.count || 0, avg_sleep: Math.round((sleepAvg?.avg || 0) * 10) / 10, last_appointment: lastAppointment };
    }));

    return res.json(enriched);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/doctor/patients/:patientId/analytics
router.get("/patients/:patientId/analytics", authenticate, requireRole("doctor", "admin"), async (req: AuthRequest, res) => {
  try {
    const { patientId } = req.params;
    const { from, to } = req.query;
    const fromDate = (from as string) || new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0];
    const toDate = (to as string) || new Date().toISOString().split("T")[0];
    const db = await getDb();
    const patient = await db.get("SELECT id, name, email, avatar, gender, date_of_birth, weight, height, blood_group, occupation FROM users WHERE id = ?", patientId) as any;
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    const vitals = await db.all("SELECT * FROM vital_measurements WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date ASC", patientId, fromDate, toDate);
    const activities = await db.all("SELECT * FROM activities WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date ASC", patientId, fromDate, toDate);
    const sleep = await db.all("SELECT * FROM sleep_logs WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date ASC", patientId, fromDate, toDate);
    const meals = await db.all("SELECT date, SUM(calories) as total_calories, SUM(protein) as total_protein, SUM(carbs) as total_carbs FROM meals WHERE user_id = ? AND date BETWEEN ? AND ? GROUP BY date ORDER BY date ASC", patientId, fromDate, toDate);
    const reports = await db.all("SELECT * FROM medical_reports WHERE user_id = ? ORDER BY created_at DESC LIMIT 5", patientId);
    const goals = await db.all("SELECT * FROM goals WHERE user_id = ? AND status = 'active'", patientId);
    return res.json({ patient, vitals, activities, sleep, meals, reports, goals });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/doctor/profile
router.get("/profile", authenticate, requireRole("doctor"), async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    return res.json(await db.get("SELECT * FROM doctor_profiles WHERE user_id = ?", req.user!.id));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// PUT /api/doctor/profile
router.put("/profile", authenticate, requireRole("doctor"), async (req: AuthRequest, res) => {
  try {
    const { specialization, clinic_name, clinic_address, experience_years, bio, consultation_fee, available_days } = req.body;
    const db = await getDb();
    const existing = await db.get("SELECT id FROM doctor_profiles WHERE user_id = ?", req.user!.id);
    if (existing) {
      await db.run("UPDATE doctor_profiles SET specialization=?,clinic_name=?,clinic_address=?,experience_years=?,bio=?,consultation_fee=?,available_days=? WHERE user_id=?", specialization, clinic_name, clinic_address, experience_years, bio, consultation_fee, JSON.stringify(available_days || []), req.user!.id);
    } else {
      await db.run("INSERT INTO doctor_profiles (id, user_id, specialization, clinic_name, clinic_address, experience_years, bio, consultation_fee) VALUES (?,?,?,?,?,?,?,?)", uuid(), req.user!.id, specialization, clinic_name, clinic_address, experience_years, bio, consultation_fee);
    }
    return res.json(await db.get("SELECT * FROM doctor_profiles WHERE user_id = ?", req.user!.id));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
