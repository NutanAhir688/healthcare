import { Router } from "express";
import bcrypt from "bcryptjs";
import { v4 as uuid } from "uuid";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest, generateTokens } from "../middleware/auth";
import jwt from "jsonwebtoken";

const router = Router();

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role = "user", gender, height, weight, date_of_birth, occupation } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "Name, email and password required" });
    const db = await getDb();
    const exists = await db.get("SELECT id FROM users WHERE email = ?", email);
    if (exists) return res.status(409).json({ error: "Email already registered" });
    const id = uuid();
    const hash = bcrypt.hashSync(password, 10);
    await db.run("INSERT INTO users (id, name, email, password_hash, role, gender, height, weight, date_of_birth, occupation, email_verified) VALUES (?,?,?,?,?,?,?,?,?,?,1)", id, name, email, hash, role, gender||null, height||null, weight||null, date_of_birth||null, occupation||null);
    if (role === "doctor") {
      await db.run("INSERT INTO doctor_profiles (id, user_id, is_verified, is_approved) VALUES (?,?,0,0)", uuid(), id);
    }
    const user = await db.get("SELECT id, name, email, role, gender, height, weight, date_of_birth, occupation, avatar FROM users WHERE id = ?", id);
    const tokens = generateTokens({ id, role, email });
    await db.run("INSERT INTO refresh_tokens (id, user_id, token, expires_at) VALUES (?,?,?,datetime('now', '+7 days'))", uuid(), id, tokens.refreshToken);
    return res.status(201).json({ user, ...tokens });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password required" });
    const db = await getDb();
    const user = await db.get("SELECT * FROM users WHERE email = ? AND is_active = 1", email) as any;
    if (!user || !bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: "Invalid email or password" });
    const tokens = generateTokens({ id: user.id, role: user.role, email: user.email });
    await db.run("INSERT INTO refresh_tokens (id, user_id, token, expires_at) VALUES (?,?,?,datetime('now', '+7 days'))", uuid(), user.id, tokens.refreshToken);
    const { password_hash, ...safeUser } = user;
    return res.json({ user: safeUser, ...tokens });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

router.post("/refresh", async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: "Refresh token required" });
    const secret = process.env.JWT_REFRESH_SECRET || "healthtrack_refresh_secret_2026";
    const decoded = jwt.verify(refreshToken, secret) as any;
    const db = await getDb();
    const stored = await db.get("SELECT * FROM refresh_tokens WHERE token = ? AND expires_at > datetime('now')", refreshToken);
    if (!stored) return res.status(401).json({ error: "Invalid refresh token" });
    const tokens = generateTokens({ id: decoded.id, role: decoded.role, email: decoded.email });
    await db.run("DELETE FROM refresh_tokens WHERE token = ?", refreshToken);
    await db.run("INSERT INTO refresh_tokens (id, user_id, token, expires_at) VALUES (?,?,?,datetime('now', '+7 days'))", uuid(), decoded.id, tokens.refreshToken);
    return res.json(tokens);
  } catch { return res.status(401).json({ error: "Invalid refresh token" }); }
});

router.post("/logout", authenticate, async (req: AuthRequest, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) { const db = await getDb(); await db.run("DELETE FROM refresh_tokens WHERE token = ?", refreshToken); }
  return res.json({ message: "Logged out" });
});

export default router;
