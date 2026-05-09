import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

// GET /api/vitals/bmi/current — must be before /:id routes
router.get("/bmi/current", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const user = await db.get("SELECT weight, height FROM users WHERE id = ?", req.user!.id) as any;
    if (!user?.weight || !user?.height) return res.json({ bmi: null, category: null });
    const bmi = Math.round((user.weight / Math.pow(user.height / 100, 2)) * 10) / 10;
    let category = "Normal";
    if (bmi < 18.5) category = "Underweight";
    else if (bmi >= 25 && bmi < 30) category = "Overweight";
    else if (bmi >= 30) category = "Obese";
    return res.json({ bmi, category, weight: user.weight, height: user.height });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/vitals
router.get("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const { type, from, to, limit = 50 } = req.query;
    const db = await getDb();
    let q = "SELECT * FROM vital_measurements WHERE user_id = ?"; const p: any[] = [req.user!.id];
    if (type) { q += " AND type = ?"; p.push(type); }
    if (from) { q += " AND date >= ?"; p.push(from); }
    if (to) { q += " AND date <= ?"; p.push(to); }
    q += " ORDER BY date DESC, created_at DESC LIMIT ?"; p.push(Number(limit));
    return res.json(await db.all(q, ...p));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/vitals
router.post("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const { type, value1, value2, unit, notes, date, time } = req.body;
    if (!type || value1 === undefined || !date) return res.status(400).json({ error: "type, value1, date required" });
    const db = await getDb();
    const id = uuid();

    if (type === "weight") {
      const user = await db.get("SELECT height FROM users WHERE id = ?", req.user!.id) as any;
      await db.run("UPDATE users SET weight = ? WHERE id = ?", value1, req.user!.id);
      if (user?.height) {
        const bmi = Math.round((Number(value1) / Math.pow(user.height / 100, 2)) * 10) / 10;
        await db.run("INSERT INTO vital_measurements (id, user_id, type, value1, unit, date, time) VALUES (?,?,?,?,?,?,?)", uuid(), req.user!.id, "bmi", bmi, "kg/m²", date, time || null);
      }
    }
    if (type === "height") {
      await db.run("UPDATE users SET height = ? WHERE id = ?", value1, req.user!.id);
    }

    await db.run("INSERT INTO vital_measurements (id, user_id, type, value1, value2, unit, notes, date, time) VALUES (?,?,?,?,?,?,?,?,?)", id, req.user!.id, type, value1, value2 || null, unit || null, notes || null, date, time || null);
    return res.status(201).json(await db.get("SELECT * FROM vital_measurements WHERE id = ?", id));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// DELETE /api/vitals/:id
router.delete("/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const r = await db.run("DELETE FROM vital_measurements WHERE id = ? AND user_id = ?", req.params.id, req.user!.id);
    if (!r.changes) return res.status(404).json({ error: "Record not found" });
    return res.json({ message: "Deleted" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
