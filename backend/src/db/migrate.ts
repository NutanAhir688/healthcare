import sqlite3 from "sqlite3";
import { open, Database } from "sqlite";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(__dirname, "../../data/healthtrack.db");
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

let _db: Database | null = null;

export async function getDb(): Promise<Database> {
  if (_db) return _db;
  _db = await open({ filename: DB_PATH, driver: sqlite3.Database });
  await _db.run("PRAGMA journal_mode = WAL");
  await _db.run("PRAGMA foreign_keys = ON");
  return _db;
}

export async function initDatabase() {
  const db = await getDb();

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user',
      avatar TEXT, date_of_birth TEXT, gender TEXT, height REAL, weight REAL,
      occupation TEXT, bio TEXT, phone TEXT, address TEXT, blood_group TEXT,
      allergies TEXT, is_active INTEGER DEFAULT 1, email_verified INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));

    CREATE TABLE IF NOT EXISTS doctor_profiles (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE, license_number TEXT,
      specialization TEXT, clinic_name TEXT, clinic_address TEXT, experience_years INTEGER,
      bio TEXT, consultation_fee REAL,
      available_days TEXT DEFAULT '["Monday","Tuesday","Wednesday","Thursday","Friday"]',
      is_verified INTEGER DEFAULT 0, is_approved INTEGER DEFAULT 0,
      rating REAL DEFAULT 0, total_patients INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, token TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, type TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL, calories_burned REAL, distance_km REAL,
      intensity TEXT DEFAULT 'moderate', notes TEXT, date TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS meals (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, meal_type TEXT NOT NULL,
      food_name TEXT NOT NULL, quantity REAL DEFAULT 1, unit TEXT DEFAULT 'serving',
      calories REAL, protein REAL, carbs REAL, fat REAL, fiber REAL, sugar REAL,
      date TEXT NOT NULL, time TEXT, notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS water_logs (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, amount_ml INTEGER NOT NULL,
      date TEXT NOT NULL, time TEXT, created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS sleep_logs (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, bedtime TEXT NOT NULL,
      wake_time TEXT NOT NULL, duration_hours REAL, quality_score INTEGER,
      deep_sleep_hours REAL, rem_sleep_hours REAL, interruptions INTEGER DEFAULT 0,
      notes TEXT, date TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS vital_measurements (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, type TEXT NOT NULL,
      value1 REAL, value2 REAL, unit TEXT, notes TEXT, date TEXT NOT NULL, time TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, type TEXT NOT NULL,
      title TEXT, target_value REAL NOT NULL, current_value REAL DEFAULT 0,
      unit TEXT, start_date TEXT, end_date TEXT, status TEXT DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY, patient_id TEXT NOT NULL, doctor_id TEXT NOT NULL,
      date TEXT NOT NULL, time TEXT NOT NULL, duration_minutes INTEGER DEFAULT 30,
      type TEXT DEFAULT 'consultation', status TEXT DEFAULT 'scheduled', notes TEXT,
      meeting_link TEXT, created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES users(id),
      FOREIGN KEY (doctor_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS medical_reports (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL,
      description TEXT, file_path TEXT, file_name TEXT, file_type TEXT,
      report_type TEXT, date TEXT, shared_with TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS patient_doctor_connections (
      id TEXT PRIMARY KEY, patient_id TEXT NOT NULL, doctor_id TEXT NOT NULL,
      status TEXT DEFAULT 'active', share_activity INTEGER DEFAULT 1,
      share_nutrition INTEGER DEFAULT 1, share_sleep INTEGER DEFAULT 1,
      share_vitals INTEGER DEFAULT 1, connected_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES users(id),
      FOREIGN KEY (doctor_id) REFERENCES users(id),
      UNIQUE(patient_id, doctor_id));

    CREATE TABLE IF NOT EXISTS doctor_patient_requests (
      id TEXT PRIMARY KEY, patient_id TEXT NOT NULL, doctor_id TEXT NOT NULL,
      message TEXT, status TEXT DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES users(id),
      FOREIGN KEY (doctor_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY, room_id TEXT NOT NULL, sender_id TEXT NOT NULL,
      receiver_id TEXT NOT NULL, content TEXT NOT NULL, type TEXT DEFAULT 'text',
      attachment_url TEXT, is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (sender_id) REFERENCES users(id),
      FOREIGN KEY (receiver_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL,
      message TEXT NOT NULL, type TEXT DEFAULT 'info', is_read INTEGER DEFAULT 0,
      link TEXT, created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id));

    CREATE TABLE IF NOT EXISTS feature_toggles (
      id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL, display_name TEXT,
      description TEXT, is_enabled INTEGER DEFAULT 1,
      updated_at TEXT DEFAULT (datetime('now')));

    CREATE TABLE IF NOT EXISTS food_database (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, calories_per_100g REAL,
      protein_per_100g REAL, carbs_per_100g REAL, fat_per_100g REAL,
      fiber_per_100g REAL, sugar_per_100g REAL, category TEXT);

    CREATE TABLE IF NOT EXISTS step_logs (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, steps INTEGER DEFAULT 0,
      distance_km REAL DEFAULT 0, flights_climbed INTEGER DEFAULT 0,
      standing_hours INTEGER DEFAULT 0, exercise_minutes INTEGER DEFAULT 0,
      calories_active REAL DEFAULT 0, date TEXT NOT NULL, source TEXT DEFAULT 'manual',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id));
  `);

  console.log("✅ Database initialized");
}
