import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

router.get("/food-search", authenticate, async (req: AuthRequest, res) => {
  const db = await getDb();
  return res.json(await db.all("SELECT * FROM food_database WHERE name LIKE ? LIMIT 10", `%${req.query.q||""}%`));
});

router.get("/daily-summary", authenticate, async (req: AuthRequest, res) => {
  const date = req.query.date || new Date().toISOString().split("T")[0];
  const db = await getDb();
  return res.json(await db.get("SELECT SUM(calories) as total_calories, SUM(protein) as total_protein, SUM(carbs) as total_carbs, SUM(fat) as total_fat, SUM(fiber) as total_fiber FROM meals WHERE user_id = ? AND date = ?", req.user!.id, date));
});

router.get("/", authenticate, async (req: AuthRequest, res) => {
  const { date, from, to, meal_type } = req.query;
  const db = await getDb();
  let q = "SELECT * FROM meals WHERE user_id = ?"; const p: any[] = [req.user!.id];
  if (date) { q+=" AND date=?"; p.push(date); } if (from) { q+=" AND date>=?"; p.push(from); } if (to) { q+=" AND date<=?"; p.push(to); } if (meal_type) { q+=" AND meal_type=?"; p.push(meal_type); }
  return res.json(await db.all(q+" ORDER BY date DESC, created_at DESC LIMIT 200", ...p));
});

router.post("/", authenticate, async (req: AuthRequest, res) => {
  const { meal_type, food_name, quantity=1, unit="serving", calories, protein, carbs, fat, fiber, sugar, date, time, notes } = req.body;
  if (!meal_type||!food_name||!date) return res.status(400).json({ error: "meal_type, food_name, date required" });
  const db = await getDb();
  let [cal,prot,carb,f,fi,su] = [calories, protein, carbs, fat, fiber, sugar];
  if (!cal) {
    const food = await db.get("SELECT * FROM food_database WHERE name LIKE ? LIMIT 1", `%${food_name}%`) as any;
    if (food) {
      const q = Number(quantity)*100;
      cal=Math.round(food.calories_per_100g*q/100); prot=Math.round(food.protein_per_100g*q/100*10)/10;
      carb=Math.round(food.carbs_per_100g*q/100*10)/10; f=Math.round(food.fat_per_100g*q/100*10)/10;
      fi=Math.round(food.fiber_per_100g*q/100*10)/10; su=Math.round((food.sugar_per_100g||0)*q/100*10)/10;
    }
  }
  const id = uuid();
  await db.run("INSERT INTO meals (id, user_id, meal_type, food_name, quantity, unit, calories, protein, carbs, fat, fiber, sugar, date, time, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", id, req.user!.id, meal_type, food_name, quantity, unit, cal||0, prot||0, carb||0, f||0, fi||0, su||0, date, time||null, notes||null);
  return res.status(201).json(await db.get("SELECT * FROM meals WHERE id = ?", id));
});

router.put("/:id", authenticate, async (req: AuthRequest, res) => {
  const db = await getDb();
  const m = await db.get("SELECT * FROM meals WHERE id = ? AND user_id = ?", req.params.id, req.user!.id) as any;
  if (!m) return res.status(404).json({ error: "Meal not found" });
  const { meal_type, food_name, quantity, unit, calories, protein, carbs, fat, fiber, sugar, date, time, notes } = req.body;
  await db.run("UPDATE meals SET meal_type=?,food_name=?,quantity=?,unit=?,calories=?,protein=?,carbs=?,fat=?,fiber=?,sugar=?,date=?,time=?,notes=? WHERE id=?", meal_type??m.meal_type, food_name??m.food_name, quantity??m.quantity, unit??m.unit, calories??m.calories, protein??m.protein, carbs??m.carbs, fat??m.fat, fiber??m.fiber, sugar??m.sugar, date??m.date, time??m.time, notes??m.notes, req.params.id);
  return res.json(await db.get("SELECT * FROM meals WHERE id = ?", req.params.id));
});

router.delete("/:id", authenticate, async (req: AuthRequest, res) => {
  const db = await getDb();
  const r = await db.run("DELETE FROM meals WHERE id = ? AND user_id = ?", req.params.id, req.user!.id);
  if (!r.changes) return res.status(404).json({ error: "Meal not found" });
  return res.json({ message: "Deleted" });
});

export default router;
