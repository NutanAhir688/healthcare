import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { v4 as uuid } from "uuid";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = Router();

const storage = multer.diskStorage({
  destination: (_, __, cb) => {
    const d = path.join(__dirname, "../../uploads/reports");
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
    cb(null, d);
  },
  filename: (_, file, cb) => cb(null, `${uuid()}${path.extname(file.originalname)}`),
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

// GET /api/reports
router.get("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const reports = await db.all("SELECT * FROM medical_reports WHERE user_id = ? ORDER BY created_at DESC", req.user!.id);
    return res.json(reports);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// GET /api/reports/shared-with-me (doctor only)
router.get("/shared-with-me", authenticate, async (req: AuthRequest, res) => {
  try {
    if (req.user!.role !== "doctor") return res.status(403).json({ error: "Doctors only" });
    const db = await getDb();
    const all = await db.all("SELECT r.*, u.name as patient_name, u.avatar as patient_avatar FROM medical_reports r JOIN users u ON r.user_id = u.id") as any[];
    const mine = all.filter(r => { try { return JSON.parse(r.shared_with || "[]").includes(req.user!.id); } catch { return false; } });
    return res.json(mine);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/reports/upload
router.post("/upload", authenticate, upload.single("file"), async (req: AuthRequest, res) => {
  try {
    const { title, description, report_type, date } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });
    const db = await getDb();
    const id = uuid();
    const file_path = req.file ? `/uploads/reports/${req.file.filename}` : null;
    await db.run("INSERT INTO medical_reports (id, user_id, title, description, file_path, file_name, file_type, report_type, date) VALUES (?,?,?,?,?,?,?,?,?)", id, req.user!.id, title, description || null, file_path, req.file?.originalname || null, req.file?.mimetype || null, report_type || "general", date || new Date().toISOString().split("T")[0]);
    return res.status(201).json(await db.get("SELECT * FROM medical_reports WHERE id = ?", id));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// POST /api/reports/:id/share
router.post("/:id/share", authenticate, async (req: AuthRequest, res) => {
  try {
    const { doctor_id } = req.body;
    const db = await getDb();
    const report = await db.get("SELECT * FROM medical_reports WHERE id = ? AND user_id = ?", req.params.id, req.user!.id) as any;
    if (!report) return res.status(404).json({ error: "Report not found" });
    const shared = JSON.parse(report.shared_with || "[]");
    if (!shared.includes(doctor_id)) shared.push(doctor_id);
    await db.run("UPDATE medical_reports SET shared_with = ? WHERE id = ?", JSON.stringify(shared), req.params.id);
    // Notify doctor
    await db.run("INSERT INTO notifications (id, user_id, title, message, type) VALUES (?,?,?,?,?)", uuid(), doctor_id, "Medical Report Shared", `${req.user!.email} has shared a medical report with you.`, "info");
    return res.json({ message: "Shared", shared_with: shared });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

// DELETE /api/reports/:id
router.delete("/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const report = await db.get("SELECT * FROM medical_reports WHERE id = ? AND user_id = ?", req.params.id, req.user!.id) as any;
    if (!report) return res.status(404).json({ error: "Report not found" });
    if (report.file_path) {
      const full = path.join(__dirname, "../..", report.file_path);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    }
    await db.run("DELETE FROM medical_reports WHERE id = ?", req.params.id);
    return res.json({ message: "Deleted" });
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
