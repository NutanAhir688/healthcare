import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();
const MET: Record<string, number> = { running:9.8, walking:3.8, cycling:7.5, swimming:7.0, yoga:3.0, gym:5.5, hiit:10.0, pilates:3.5, dancing:5.0, basketball:6.5, football:8.0, badminton:5.5, tennis:7.3, hiking:6.0, rowing:7.0, "strength training":5.0, stretching:2.5, other:4.5 };
const calcCal = (type: string, min: number, kg: number) => Math.round((MET[type.toLowerCase()]||4.5)*kg*(min/60)*10)/10;

router.get("/", authenticate, async (req: AuthRequest, res) => {
  const { from, to, type, limit = 50 } = req.query;
  const db = await getDb();
  let q = "SELECT * FROM activities WHERE user_id = ?"; const p: any[] = [req.user!.id];
  if (from) { q += " AND date >= ?"; p.push(from); } if (to) { q += " AND date <= ?"; p.push(to); }
  if (type) { q += " AND type = ?"; p.push(type); }
  return res.json(await db.all(q + " ORDER BY date DESC LIMIT ?", ...p, Number(limit)));
});

router.post("/", authenticate, async (req: AuthRequest, res) => {
  const { type, duration_minutes, distance_km, intensity, notes, date } = req.body;
  if (!type||!duration_minutes||!date) return res.status(400).json({ error: "type, duration_minutes, date required" });
  const db = await getDb();
  const user = await db.get("SELECT weight FROM users WHERE id = ?", req.user!.id) as any;
  const cal = calcCal(type, Number(duration_minutes), user?.weight||70);
  const id = uuid();
  await db.run("INSERT INTO activities (id, user_id, type, duration_minutes, calories_burned, distance_km, intensity, notes, date) VALUES (?,?,?,?,?,?,?,?,?)", id, req.user!.id, type, duration_minutes, cal, distance_km||null, intensity||"moderate", notes||null, date);
  return res.status(201).json(await db.get("SELECT * FROM activities WHERE id = ?", id));
});

router.put("/:id", authenticate, async (req: AuthRequest, res) => {
  const db = await getDb();
  const a = await db.get("SELECT * FROM activities WHERE id = ? AND user_id = ?", req.params.id, req.user!.id) as any;
  if (!a) return res.status(404).json({ error: "Activity not found" });
  const { type, duration_minutes, distance_km, intensity, notes, date } = req.body;
  const user = await db.get("SELECT weight FROM users WHERE id = ?", req.user!.id) as any;
  const cal = (type&&duration_minutes) ? calcCal(type||a.type, Number(duration_minutes||a.duration_minutes), user?.weight||70) : a.calories_burned;
  await db.run("UPDATE activities SET type=?,duration_minutes=?,calories_burned=?,distance_km=?,intensity=?,notes=?,date=? WHERE id=?", type||a.type, duration_minutes||a.duration_minutes, cal, distance_km??a.distance_km, intensity||a.intensity, notes??a.notes, date||a.date, req.params.id);
  return res.json(await db.get("SELECT * FROM activities WHERE id = ?", req.params.id));
});

router.delete("/:id", authenticate, async (req: AuthRequest, res) => {
  const db = await getDb();
  const r = await db.run("DELETE FROM activities WHERE id = ? AND user_id = ?", req.params.id, req.user!.id);
  if (!r.changes) return res.status(404).json({ error: "Activity not found" });
  return res.json({ message: "Deleted" });
});

router.get("/stats/summary", authenticate, async (req: AuthRequest, res) => {
  const { from, to } = req.query;
  const db = await getDb();
  let q = "SELECT SUM(calories_burned) as total_calories, SUM(duration_minutes) as total_minutes, COUNT(*) as total_sessions FROM activities WHERE user_id = ?"; const p: any[] = [req.user!.id];
  if (from) { q += " AND date >= ?"; p.push(from); } if (to) { q += " AND date <= ?"; p.push(to); }
  return res.json(await db.get(q, ...p));
});

export default router;
