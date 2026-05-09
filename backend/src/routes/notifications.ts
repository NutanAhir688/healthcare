import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

// GET /api/notifications
router.get("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const notifications = await db.all("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50", req.user!.id);
    const { c: unreadCount } = await db.get("SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND is_read = 0", req.user!.id) as any;
    return res.json({ notifications, unreadCount });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// PATCH /api/notifications/:id/read
router.patch("/:id/read", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    await db.run("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?", req.params.id, req.user!.id);
    return res.json({ message: "Marked as read" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// PATCH /api/notifications/read-all
router.patch("/read-all", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    await db.run("UPDATE notifications SET is_read = 1 WHERE user_id = ?", req.user!.id);
    return res.json({ message: "All marked as read" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// DELETE /api/notifications/:id
router.delete("/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    await db.run("DELETE FROM notifications WHERE id = ? AND user_id = ?", req.params.id, req.user!.id);
    return res.json({ message: "Deleted" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
