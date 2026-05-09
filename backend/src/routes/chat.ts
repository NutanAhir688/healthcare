import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";

const router = Router();

const getRoomId = (a: string, b: string) => [a, b].sort().join("_");

// GET /api/chat/rooms
router.get("/rooms", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const others = await db.all(`SELECT DISTINCT CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END as other_id FROM messages WHERE sender_id = ? OR receiver_id = ?`, req.user!.id, req.user!.id, req.user!.id) as any[];
    const rooms = await Promise.all(others.map(async ({ other_id }) => {
      const other = await db.get("SELECT id, name, email, avatar, role FROM users WHERE id = ?", other_id) as any;
      const lastMsg = await db.get("SELECT content, created_at FROM messages WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)) ORDER BY created_at DESC LIMIT 1", req.user!.id, other_id, other_id, req.user!.id) as any;
      const { c: unread } = await db.get("SELECT COUNT(*) as c FROM messages WHERE sender_id = ? AND receiver_id = ? AND is_read = 0", other_id, req.user!.id) as any;
      return { roomId: getRoomId(req.user!.id, other_id), other, lastMessage: lastMsg?.content, lastMessageTime: lastMsg?.created_at, unreadCount: unread };
    }));
    return res.json(rooms);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/chat/messages/:otherUserId
router.get("/messages/:otherUserId", authenticate, async (req: AuthRequest, res) => {
  try {
    const { otherUserId } = req.params;
    const db = await getDb();
    const messages = await db.all(`SELECT m.*, u.name as sender_name, u.avatar as sender_avatar FROM messages m JOIN users u ON m.sender_id = u.id WHERE (m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?) ORDER BY m.created_at ASC LIMIT 100`, req.user!.id, otherUserId, otherUserId, req.user!.id);
    await db.run("UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ?", otherUserId, req.user!.id);
    return res.json(messages);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/chat/messages
router.post("/messages", authenticate, async (req: AuthRequest, res) => {
  try {
    const { receiver_id, content, type = "text", attachment_url } = req.body;
    if (!receiver_id || !content) return res.status(400).json({ error: "receiver_id and content required" });
    const db = await getDb();
    const id = uuid();
    const roomId = getRoomId(req.user!.id, receiver_id);
    await db.run("INSERT INTO messages (id, room_id, sender_id, receiver_id, content, type, attachment_url) VALUES (?,?,?,?,?,?,?)", id, roomId, req.user!.id, receiver_id, content, type, attachment_url || null);
    const msg = await db.get("SELECT m.*, u.name as sender_name, u.avatar as sender_avatar FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.id = ?", id);
    return res.status(201).json(msg);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
