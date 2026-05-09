import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

// GET /api/goals
router.get("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const today = new Date().toISOString().split("T")[0];
    const goals = await db.all("SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC", req.user!.id) as any[];

    const enriched = await Promise.all(goals.map(async (g) => {
      let current = g.current_value;
      if (g.type === "steps") {
        const s = await db.get("SELECT steps FROM step_logs WHERE user_id = ? AND date = ?", req.user!.id, today) as any;
        current = s?.steps || 0;
      } else if (g.type === "calories") {
        const a = await db.get("SELECT SUM(calories_burned) as total FROM activities WHERE user_id = ? AND date = ?", req.user!.id, today) as any;
        current = a?.total || 0;
      } else if (g.type === "water") {
        const w = await db.get("SELECT SUM(amount_ml) as total FROM water_logs WHERE user_id = ? AND date = ?", req.user!.id, today) as any;
        current = w?.total || 0;
      } else if (g.type === "sleep") {
        const sl = await db.get("SELECT duration_hours FROM sleep_logs WHERE user_id = ? ORDER BY date DESC LIMIT 1", req.user!.id) as any;
        current = sl?.duration_hours || 0;
      } else if (g.type === "weight") {
        const u = await db.get("SELECT weight FROM users WHERE id = ?", req.user!.id) as any;
        current = u?.weight || g.current_value;
      }
      const progress = Math.min(100, g.target_value > 0 ? Math.round((current / g.target_value) * 100) : 0);
      return { ...g, current_value: current, progress };
    }));

    return res.json(enriched);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/goals
router.post("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const { type, title, target_value, unit, start_date, end_date } = req.body;
    if (!type || !target_value) return res.status(400).json({ error: "type and target_value required" });
    const db = await getDb();
    const id = uuid();
    await db.run("INSERT INTO goals (id, user_id, type, title, target_value, unit, start_date, end_date) VALUES (?,?,?,?,?,?,?,?)", id, req.user!.id, type, title || type, target_value, unit || null, start_date || null, end_date || null);
    return res.status(201).json(await db.get("SELECT * FROM goals WHERE id = ?", id));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// PUT /api/goals/:id
router.put("/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const g = await db.get("SELECT * FROM goals WHERE id = ? AND user_id = ?", req.params.id, req.user!.id) as any;
    if (!g) return res.status(404).json({ error: "Goal not found" });
    const { type, title, target_value, current_value, unit, start_date, end_date, status } = req.body;
    await db.run("UPDATE goals SET type=?,title=?,target_value=?,current_value=?,unit=?,start_date=?,end_date=?,status=? WHERE id=?", type ?? g.type, title ?? g.title, target_value ?? g.target_value, current_value ?? g.current_value, unit ?? g.unit, start_date ?? g.start_date, end_date ?? g.end_date, status ?? g.status, req.params.id);
    return res.json(await db.get("SELECT * FROM goals WHERE id = ?", req.params.id));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// DELETE /api/goals/:id
router.delete("/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const r = await db.run("DELETE FROM goals WHERE id = ? AND user_id = ?", req.params.id, req.user!.id);
    if (!r.changes) return res.status(404).json({ error: "Goal not found" });
    return res.json({ message: "Deleted" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
