import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

function calcQuality(hrs: number, interrupts: number): number {
  let s = 5;
  if (hrs < 5) s -= 2; else if (hrs < 6) s -= 1; else if (hrs > 9) s -= 1;
  s -= Math.min(interrupts, 3);
  return Math.max(1, Math.min(5, s));
}

// GET /api/sleep
router.get("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const { from, to, limit = 30 } = req.query;
    const db = await getDb();
    let q = "SELECT * FROM sleep_logs WHERE user_id = ?"; const p: any[] = [req.user!.id];
    if (from) { q += " AND date >= ?"; p.push(from); }
    if (to) { q += " AND date <= ?"; p.push(to); }
    q += " ORDER BY date DESC LIMIT ?"; p.push(Number(limit));
    const logs = await db.all(q, ...p) as any[];
    const avgDuration = logs.length ? logs.reduce((s, l) => s + l.duration_hours, 0) / logs.length : 0;
    const avgQuality = logs.length ? logs.reduce((s, l) => s + (l.quality_score || 0), 0) / logs.length : 0;
    return res.json({ logs, avg_duration: Math.round(avgDuration * 10) / 10, avg_quality: Math.round(avgQuality * 10) / 10 });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/sleep
router.post("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const { bedtime, wake_time, quality_score, deep_sleep_hours, rem_sleep_hours, interruptions = 0, notes, date } = req.body;
    if (!bedtime || !wake_time || !date) return res.status(400).json({ error: "bedtime, wake_time, date required" });
    const durationMs = new Date(wake_time).getTime() - new Date(bedtime).getTime();
    const duration_hours = Math.round((durationMs / 3600000) * 10) / 10;
    const finalQuality = quality_score || calcQuality(duration_hours, Number(interruptions));
    const db = await getDb();
    const id = uuid();
    await db.run("INSERT INTO sleep_logs (id, user_id, bedtime, wake_time, duration_hours, quality_score, deep_sleep_hours, rem_sleep_hours, interruptions, notes, date) VALUES (?,?,?,?,?,?,?,?,?,?,?)", id, req.user!.id, bedtime, wake_time, duration_hours, finalQuality, deep_sleep_hours || null, rem_sleep_hours || null, interruptions, notes || null, date);
    return res.status(201).json(await db.get("SELECT * FROM sleep_logs WHERE id = ?", id));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// DELETE /api/sleep/:id
router.delete("/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const r = await db.run("DELETE FROM sleep_logs WHERE id = ? AND user_id = ?", req.params.id, req.user!.id);
    if (!r.changes) return res.status(404).json({ error: "Log not found" });
    return res.json({ message: "Deleted" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
