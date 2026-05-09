import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

// GET /api/appointments
router.get("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const { role, id: userId } = req.user!;
    let rows: any[];
    if (role === "doctor") {
      rows = await db.all(`SELECT a.*, u.name as patient_name, u.email as patient_email, u.avatar as patient_avatar FROM appointments a JOIN users u ON a.patient_id = u.id WHERE a.doctor_id = ? ORDER BY a.date DESC, a.time DESC`, userId);
    } else if (role === "admin") {
      rows = await db.all(`SELECT a.*, p.name as patient_name, d.name as doctor_name FROM appointments a JOIN users p ON a.patient_id = p.id JOIN users d ON a.doctor_id = d.id ORDER BY a.date DESC LIMIT 100`);
    } else {
      rows = await db.all(`SELECT a.*, u.name as doctor_name, u.email as doctor_email, u.avatar as doctor_avatar, dp.specialization, dp.clinic_name FROM appointments a JOIN users u ON a.doctor_id = u.id LEFT JOIN doctor_profiles dp ON a.doctor_id = dp.user_id WHERE a.patient_id = ? ORDER BY a.date DESC, a.time DESC`, userId);
    }
    return res.json(rows);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/appointments
router.post("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const { doctor_id, date, time, type, notes, duration_minutes } = req.body;
    if (!doctor_id || !date || !time) return res.status(400).json({ error: "doctor_id, date, time required" });
    const db = await getDb();
    const doctor = await db.get("SELECT id FROM users WHERE id = ? AND role = 'doctor'", doctor_id);
    if (!doctor) return res.status(404).json({ error: "Doctor not found" });
    const id = uuid();
    await db.run("INSERT INTO appointments (id, patient_id, doctor_id, date, time, type, notes, duration_minutes) VALUES (?,?,?,?,?,?,?,?)", id, req.user!.id, doctor_id, date, time, type || "consultation", notes || null, duration_minutes || 30);
    const appt = await db.get(`SELECT a.*, u.name as doctor_name, dp.specialization, dp.clinic_name FROM appointments a JOIN users u ON a.doctor_id = u.id LEFT JOIN doctor_profiles dp ON a.doctor_id = dp.user_id WHERE a.id = ?`, id);
    return res.status(201).json(appt);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// PATCH /api/appointments/:id/status
router.patch("/:id/status", authenticate, async (req: AuthRequest, res) => {
  try {
    const { status } = req.body;
    const db = await getDb();
    const appt = await db.get("SELECT * FROM appointments WHERE id = ?", req.params.id) as any;
    if (!appt) return res.status(404).json({ error: "Appointment not found" });
    if (req.user!.role === "user" && appt.patient_id !== req.user!.id) return res.status(403).json({ error: "Forbidden" });
    if (req.user!.role === "doctor" && appt.doctor_id !== req.user!.id) return res.status(403).json({ error: "Forbidden" });
    await db.run("UPDATE appointments SET status = ? WHERE id = ?", status, req.params.id);
    return res.json({ message: "Status updated", status });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// DELETE /api/appointments/:id
router.delete("/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const appt = await db.get("SELECT * FROM appointments WHERE id = ?", req.params.id) as any;
    if (!appt) return res.status(404).json({ error: "Appointment not found" });
    if (appt.patient_id !== req.user!.id && req.user!.role !== "admin") return res.status(403).json({ error: "Forbidden" });
    await db.run("DELETE FROM appointments WHERE id = ?", req.params.id);
    return res.json({ message: "Deleted" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
