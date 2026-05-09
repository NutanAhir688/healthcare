import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import multer from "multer";
import path from "path";
import { v4 as uuid } from "uuid";
import fs from "fs";

const router = Router();
const storage = multer.diskStorage({
  destination: (_, __, cb) => { const d = path.join(__dirname, "../../uploads/avatars"); if (!fs.existsSync(d)) fs.mkdirSync(d, {recursive:true}); cb(null, d); },
  filename: (_, file, cb) => cb(null, `${uuid()}${path.extname(file.originalname)}`),
});
const upload = multer({ storage, limits: { fileSize: 5*1024*1024 } });

router.get("/me", authenticate, async (req: AuthRequest, res) => {
  const db = await getDb();
  const user = await db.get("SELECT id, name, email, role, avatar, date_of_birth, gender, height, weight, occupation, bio, phone, address, blood_group, allergies, is_active, created_at FROM users WHERE id = ?", req.user!.id) as any;
  if (!user) return res.status(404).json({ error: "User not found" });
  if (user.role === "doctor") user.doctorProfile = await db.get("SELECT * FROM doctor_profiles WHERE user_id = ?", user.id);
  return res.json(user);
});

router.put("/me", authenticate, async (req: AuthRequest, res) => {
  const db = await getDb();
  const { name, gender, height, weight, date_of_birth, occupation, bio, phone, address, blood_group, allergies, current_password, new_password } = req.body;

  // Handle password change
  if (current_password && new_password) {
    const userRow = await db.get("SELECT password_hash FROM users WHERE id = ?", req.user!.id) as any;
    const bcrypt = require("bcryptjs");
    if (!bcrypt.compareSync(current_password, userRow.password_hash))
      return res.status(400).json({ error: "Current password is incorrect" });
    const newHash = bcrypt.hashSync(new_password, 10);
    await db.run("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?", newHash, req.user!.id);
    return res.json({ message: "Password updated successfully" });
  }

  await db.run("UPDATE users SET name=?,gender=?,height=?,weight=?,date_of_birth=?,occupation=?,bio=?,phone=?,address=?,blood_group=?,allergies=?,updated_at=datetime('now') WHERE id=?", name, gender, height, weight, date_of_birth, occupation, bio, phone, address, blood_group, allergies, req.user!.id);
  const user = await db.get("SELECT id, name, email, role, avatar, date_of_birth, gender, height, weight, occupation, bio, phone, address, blood_group, allergies FROM users WHERE id = ?", req.user!.id);
  return res.json(user);
});

router.post("/me/avatar", authenticate, upload.single("avatar"), async (req: AuthRequest, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const avatarUrl = `/uploads/avatars/${req.file.filename}`;
  const db = await getDb();
  await db.run("UPDATE users SET avatar=? WHERE id=?", avatarUrl, req.user!.id);
  return res.json({ avatar: avatarUrl });
});

router.get("/search", authenticate, async (req: AuthRequest, res) => {
  const { q = "", role } = req.query;
  const db = await getDb();
  let query = "SELECT id, name, email, role, avatar FROM users WHERE is_active = 1";
  const params: any[] = [];
  if (q) { query += " AND (name LIKE ? OR email LIKE ?)"; params.push(`%${q}%`, `%${q}%`); }
  if (role) { query += " AND role = ?"; params.push(role); }
  return res.json(await db.all(query + " LIMIT 20", ...params));
});

export default router;
