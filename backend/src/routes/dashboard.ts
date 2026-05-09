import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

// GET /api/dashboard/summary
router.get("/summary", authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const today = new Date().toISOString().split("T")[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];
    const db = await getDb();

    const [user, stepsToday, caloriesIn, caloriesOut, waterToday, lastSleep, latestWeight, latestBP, latestHR, latestSpO2, weeklySteps, weeklySleep, weeklyWeight, goals, upcomingAppts, { c: unreadNotifs }] = await Promise.all([
      db.get("SELECT name, weight, height, avatar, gender FROM users WHERE id = ?", userId) as Promise<any>,
      db.get("SELECT * FROM step_logs WHERE user_id = ? AND date = ?", userId, today) as Promise<any>,
      db.get("SELECT SUM(calories) as total FROM meals WHERE user_id = ? AND date = ?", userId, today) as Promise<any>,
      db.get("SELECT SUM(calories_burned) as total FROM activities WHERE user_id = ? AND date = ?", userId, today) as Promise<any>,
      db.get("SELECT SUM(amount_ml) as total FROM water_logs WHERE user_id = ? AND date = ?", userId, today) as Promise<any>,
      db.get("SELECT duration_hours, quality_score FROM sleep_logs WHERE user_id = ? ORDER BY date DESC LIMIT 1", userId) as Promise<any>,
      db.get("SELECT value1 FROM vital_measurements WHERE user_id = ? AND type = 'weight' ORDER BY date DESC LIMIT 1", userId) as Promise<any>,
      db.get("SELECT value1, value2 FROM vital_measurements WHERE user_id = ? AND type = 'blood_pressure' ORDER BY date DESC LIMIT 1", userId) as Promise<any>,
      db.get("SELECT value1 FROM vital_measurements WHERE user_id = ? AND type = 'heart_rate' ORDER BY date DESC LIMIT 1", userId) as Promise<any>,
      db.get("SELECT value1 FROM vital_measurements WHERE user_id = ? AND type = 'spo2' ORDER BY date DESC LIMIT 1", userId) as Promise<any>,
      db.all("SELECT date, steps, distance_km, calories_active FROM step_logs WHERE user_id = ? AND date >= ? ORDER BY date ASC", userId, weekAgo),
      db.all("SELECT date, duration_hours, quality_score FROM sleep_logs WHERE user_id = ? AND date >= ? ORDER BY date ASC", userId, weekAgo),
      db.all("SELECT date, value1 as weight FROM vital_measurements WHERE user_id = ? AND type = 'weight' AND date >= ? ORDER BY date ASC", userId, weekAgo),
      db.all("SELECT * FROM goals WHERE user_id = ? AND status = 'active' LIMIT 4", userId),
      db.all(`SELECT a.id, a.date, a.time, a.type, a.status, u.name as doctor_name, dp.specialization FROM appointments a JOIN users u ON a.doctor_id = u.id LEFT JOIN doctor_profiles dp ON a.doctor_id = dp.user_id WHERE a.patient_id = ? AND a.date >= ? AND a.status = 'scheduled' ORDER BY a.date ASC, a.time ASC LIMIT 3`, userId, today),
      db.get("SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND is_read = 0", userId) as Promise<any>,
    ]);

    const userWeight = latestWeight?.value1 || (user as any)?.weight;
    const bmi = userWeight && (user as any)?.height
      ? Math.round((userWeight / Math.pow((user as any).height / 100, 2)) * 10) / 10
      : null;

    // Weekly nutrition
    const weeklyCalories = await db.all("SELECT date, SUM(calories) as calories_in FROM meals WHERE user_id = ? AND date >= ? GROUP BY date ORDER BY date ASC", userId, weekAgo);
    const weeklyActivity = await db.all("SELECT date, SUM(calories_burned) as calories_out, SUM(duration_minutes) as duration FROM activities WHERE user_id = ? AND date >= ? GROUP BY date ORDER BY date ASC", userId, weekAgo);

    return res.json({
      user: { ...(user as any), bmi },
      today: {
        steps: (stepsToday as any)?.steps || 0,
        distance_km: (stepsToday as any)?.distance_km || 0,
        flights_climbed: (stepsToday as any)?.flights_climbed || 0,
        standing_hours: (stepsToday as any)?.standing_hours || 0,
        exercise_minutes: (stepsToday as any)?.exercise_minutes || 0,
        calories_in: (caloriesIn as any)?.total || 0,
        calories_out: (caloriesOut as any)?.total || 0,
        water_ml: (waterToday as any)?.total || 0,
        sleep_hours: (lastSleep as any)?.duration_hours || 0,
        sleep_quality: (lastSleep as any)?.quality_score || 0,
        weight: userWeight,
        bmi,
        blood_pressure: latestBP ? `${(latestBP as any).value1}/${(latestBP as any).value2}` : null,
        heart_rate: (latestHR as any)?.value1,
        spo2: (latestSpO2 as any)?.value1,
      },
      weekly: { steps: weeklySteps, sleep: weeklySleep, weight: weeklyWeight, calories: weeklyCalories, activity: weeklyActivity },
      goals,
      upcomingAppointments: upcomingAppts,
      unreadNotifications: (unreadNotifs as any) || 0,
    });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/dashboard/doctor-summary
router.get("/doctor-summary", authenticate, async (req: AuthRequest, res) => {
  try {
    if (req.user!.role !== "doctor") return res.status(403).json({ error: "Doctors only" });
    const db = await getDb();
    const doctorId = req.user!.id;

    const [{ c: totalPatients }, { c: pendingRequests }, upcomingAppts, recentPatients, sharedReportsAll] = await Promise.all([
      db.get("SELECT COUNT(*) as c FROM patient_doctor_connections WHERE doctor_id = ? AND status = 'active'", doctorId) as Promise<any>,
      db.get("SELECT COUNT(*) as c FROM doctor_patient_requests WHERE doctor_id = ? AND status = 'pending'", doctorId) as Promise<any>,
      db.all(`SELECT a.*, u.name as patient_name, u.avatar FROM appointments a JOIN users u ON a.patient_id = u.id WHERE a.doctor_id = ? AND a.date >= date('now') AND a.status = 'scheduled' ORDER BY a.date ASC, a.time ASC LIMIT 5`, doctorId),
      db.all(`SELECT c.*, u.name, u.email, u.avatar, u.weight, u.height FROM patient_doctor_connections c JOIN users u ON c.patient_id = u.id WHERE c.doctor_id = ? AND c.status = 'active' ORDER BY c.connected_at DESC LIMIT 5`, doctorId),
      db.all("SELECT r.*, u.name as patient_name FROM medical_reports r JOIN users u ON r.user_id = u.id"),
    ]);

    const sharedReports = (sharedReportsAll as any[]).filter(r => {
      try { return JSON.parse(r.shared_with || "[]").includes(doctorId); } catch { return false; }
    }).slice(0, 5);

    return res.json({ totalPatients, pendingRequests, upcomingAppointments: upcomingAppts, recentPatients, sharedReports });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/dashboard/steps
router.get("/steps", authenticate, async (req: AuthRequest, res) => {
  try {
    const { date } = req.query;
    const today = (date as string) || new Date().toISOString().split("T")[0];
    const db = await getDb();
    const data = await db.get("SELECT * FROM step_logs WHERE user_id = ? AND date = ?", req.user!.id, today);
    return res.json(data || { steps: 0, distance_km: 0, flights_climbed: 0, standing_hours: 0, exercise_minutes: 0, calories_active: 0 });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/dashboard/steps
router.post("/steps", authenticate, async (req: AuthRequest, res) => {
  try {
    const { steps, distance_km, flights_climbed, standing_hours, exercise_minutes, calories_active, date, source } = req.body;
    const d = (date as string) || new Date().toISOString().split("T")[0];
    const db = await getDb();
    const existing = await db.get("SELECT id FROM step_logs WHERE user_id = ? AND date = ?", req.user!.id, d) as any;
    if (existing) {
      await db.run("UPDATE step_logs SET steps=?,distance_km=?,flights_climbed=?,standing_hours=?,exercise_minutes=?,calories_active=?,source=? WHERE id=?", steps || 0, distance_km || 0, flights_climbed || 0, standing_hours || 0, exercise_minutes || 0, calories_active || 0, source || "manual", existing.id);
    } else {
      await db.run("INSERT INTO step_logs (id, user_id, steps, distance_km, flights_climbed, standing_hours, exercise_minutes, calories_active, date, source) VALUES (?,?,?,?,?,?,?,?,?,?)", uuid(), req.user!.id, steps || 0, distance_km || 0, flights_climbed || 0, standing_hours || 0, exercise_minutes || 0, calories_active || 0, d, source || "manual");
    }
    const weekly = await db.all("SELECT * FROM step_logs WHERE user_id = ? ORDER BY date DESC LIMIT 7", req.user!.id);
    return res.json({ message: "Steps saved", weekly });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
