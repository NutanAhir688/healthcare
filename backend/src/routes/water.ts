import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

router.get("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const { date } = req.query;
    const today = (date as string) || new Date().toISOString().split("T")[0];
    const db = await getDb();
    const logs = await db.all("SELECT * FROM water_logs WHERE user_id = ? AND date = ? ORDER BY created_at ASC", req.user!.id, today);
    const total_ml = logs.reduce((sum: number, l: any) => sum + l.amount_ml, 0);
    return res.json({ logs, total_ml, date: today });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

router.post("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const { amount_ml, date, time } = req.body;
    if (!amount_ml) return res.status(400).json({ error: "amount_ml required" });
    const db = await getDb();
    const id = uuid();
    const d = (date as string) || new Date().toISOString().split("T")[0];
    await db.run("INSERT INTO water_logs (id, user_id, amount_ml, date, time) VALUES (?,?,?,?,?)", id, req.user!.id, amount_ml, d, time || null);
    return res.status(201).json(await db.get("SELECT * FROM water_logs WHERE id = ?", id));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

router.delete("/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const r = await db.run("DELETE FROM water_logs WHERE id = ? AND user_id = ?", req.params.id, req.user!.id);
    if (!r.changes) return res.status(404).json({ error: "Log not found" });
    return res.json({ message: "Deleted" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
