import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { getDb } from "../db/migrate";

const JWT_SECRET = process.env.JWT_SECRET || "healthtrack_super_secret_jwt_key_2026";

export interface AuthRequest extends Request {
  user?: { id: string; role: string; email: string };
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return res.status(401).json({ error: "No token provided" });
  const token = auth.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string; email: string };
    const db = await getDb();
    const user = await db.get("SELECT id, role, email, is_active FROM users WHERE id = ?", decoded.id);
    if (!user || !user.is_active) return res.status(401).json({ error: "User not found or inactive" });
    req.user = { id: decoded.id, role: decoded.role, email: decoded.email };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role))
      return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
    next();
  };
}

export function generateTokens(user: { id: string; role: string; email: string }) {
  const secret = process.env.JWT_SECRET || "healthtrack_super_secret_jwt_key_2026";
  const refreshSecret = process.env.JWT_REFRESH_SECRET || "healthtrack_refresh_secret_2026";
  const accessToken = jwt.sign(user, secret, { expiresIn: "15m" });
  const refreshToken = jwt.sign(user, refreshSecret, { expiresIn: "7d" });
  return { accessToken, refreshToken };
}
