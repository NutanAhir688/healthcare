import { getDb } from "./migrate";
import bcrypt from "bcryptjs";
import { v4 as uuid } from "uuid";

export async function seedDatabase() {
  const db = await getDb();
  const { count } = await db.get("SELECT COUNT(*) as count FROM users") as { count: number };
  if (count > 0) { console.log("✅ Database already seeded"); return; }

  const h = (p: string) => bcrypt.hashSync(p, 10);

  // Users
  const iu = `INSERT INTO users (id, name, email, password_hash, role, gender, height, weight, date_of_birth, occupation, blood_group, email_verified) VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`;
  await db.run(iu, "u1","Priya Sharma","priya.sharma@healthtrack.com",h("Patient@123"),"user","female",162,58,"1995-06-14","Software Engineer","B+");
  await db.run(iu, "u2","Rohan Mehta","rohan.mehta@healthtrack.com",h("Patient@456"),"user","male",175,78,"1990-02-20","Marketing Manager","O+");
  await db.run(iu, "u3","Anjali Verma","anjali.verma@healthtrack.com",h("Patient@789"),"user","female",158,55,"1998-11-03","Teacher","A+");
  await db.run(iu, "d1","Dr. Arjun Kapoor","dr.kapoor@healthtrack.com",h("Doctor@123"),"doctor","male",178,80,"1980-04-12","Doctor","AB+");
  await db.run(iu, "d2","Dr. Sneha Joshi","dr.joshi@healthtrack.com",h("Doctor@456"),"doctor","female",165,62,"1985-07-22","Doctor","B-");
  await db.run(iu, "d3","Dr. Vikram Nair","dr.nair@healthtrack.com",h("Doctor@789"),"doctor","male",180,82,"1978-09-30","Doctor","O+");
  await db.run(iu, "a1","Admin Rajesh","admin@healthtrack.com",h("Admin@2026"),"admin","male",170,72,"1982-01-15","System Administrator","A-");

  // Doctor profiles
  const idp = `INSERT INTO doctor_profiles (id, user_id, license_number, specialization, clinic_name, clinic_address, experience_years, consultation_fee, is_verified, is_approved, rating, total_patients) VALUES (?,?,?,?,?,?,?,?,1,1,?,?)`;
  await db.run(idp,"dp1","d1","MCI-2005-KAR-42301","Cardiologist","Heart Care Clinic","Mumbai, Maharashtra",18,800,4.8,120);
  await db.run(idp,"dp2","d2","MCI-2010-MH-55123","Endocrinologist","Diabetes & Hormone Center","Delhi, India",13,700,4.6,95);
  await db.run(idp,"dp3","d3","MCI-2003-KER-33210","Sports Medicine","ActiveLife Clinic","Bengaluru, Karnataka",20,600,4.9,200);

  // Connections & requests
  await db.run("INSERT INTO patient_doctor_connections (id, patient_id, doctor_id, status) VALUES (?,?,?,?)", "con1","u1","d1","active");
  await db.run("INSERT INTO patient_doctor_connections (id, patient_id, doctor_id, status) VALUES (?,?,?,?)", "con2","u2","d1","active");
  await db.run("INSERT INTO patient_doctor_connections (id, patient_id, doctor_id, status) VALUES (?,?,?,?)", "con3","u3","d2","active");
  await db.run("INSERT INTO doctor_patient_requests (id, patient_id, doctor_id, message, status) VALUES (?,?,?,?,?)", "req1","u2","d2","Hi Dr. Joshi, I need help managing my diabetes.","pending");

  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now()-86400000).toISOString().split("T")[0];
  const d2ago = new Date(Date.now()-172800000).toISOString().split("T")[0];
  const d3ago = new Date(Date.now()-259200000).toISOString().split("T")[0];

  // Activities
  const ia = "INSERT INTO activities (id, user_id, type, duration_minutes, calories_burned, distance_km, intensity, date) VALUES (?,?,?,?,?,?,?,?)";
  await db.run(ia,"act1","u1","running",30,285,4.5,"moderate",yesterday);
  await db.run(ia,"act2","u1","yoga",45,135,null,"light",d2ago);
  await db.run(ia,"act3","u1","cycling",60,420,15,"high",d3ago);
  await db.run(ia,"act4","u2","gym",50,380,null,"high",yesterday);
  await db.run(ia,"act5","u2","swimming",40,320,null,"moderate",d2ago);

  // Meals
  const im = "INSERT INTO meals (id, user_id, meal_type, food_name, quantity, unit, calories, protein, carbs, fat, fiber, date) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)";
  await db.run(im,"meal1","u1","breakfast","Oats with milk",1,"bowl",320,12,58,6,4,today);
  await db.run(im,"meal2","u1","lunch","Dal rice with vegetables",1,"plate",520,18,88,8,6,today);
  await db.run(im,"meal3","u1","dinner","Chapati with paneer curry",1,"plate",480,22,62,14,3,today);
  await db.run(im,"meal4","u2","breakfast","Egg omelette with toast",1,"serving",380,24,38,16,2,today);
  await db.run(im,"meal5","u2","lunch","Chicken salad",1,"bowl",420,42,18,14,5,today);
  await db.run(im,"meal6","u1","breakfast","Idli sambar",1,"serving",280,10,52,4,3,yesterday);

  // Water
  await db.run("INSERT INTO water_logs (id, user_id, amount_ml, date) VALUES (?,?,?,?)", uuid(),"u1",500,today);
  await db.run("INSERT INTO water_logs (id, user_id, amount_ml, date) VALUES (?,?,?,?)", uuid(),"u1",250,today);
  await db.run("INSERT INTO water_logs (id, user_id, amount_ml, date) VALUES (?,?,?,?)", uuid(),"u1",500,today);
  await db.run("INSERT INTO water_logs (id, user_id, amount_ml, date) VALUES (?,?,?,?)", uuid(),"u2",750,today);

  // Sleep
  const is = "INSERT INTO sleep_logs (id, user_id, bedtime, wake_time, duration_hours, quality_score, deep_sleep_hours, rem_sleep_hours, interruptions, date) VALUES (?,?,?,?,?,?,?,?,?,?)";
  await db.run(is,"sl1","u1","2026-04-01 22:30","2026-04-02 06:30",8.0,4,2.1,1.8,1,yesterday);
  await db.run(is,"sl2","u1","2026-03-31 23:00","2026-04-01 06:45",7.75,3,1.8,1.5,2,d2ago);
  await db.run(is,"sl3","u2","2026-04-01 22:00","2026-04-02 07:00",9.0,5,2.5,2.0,0,yesterday);

  // Vitals
  const iv = "INSERT INTO vital_measurements (id, user_id, type, value1, value2, unit, date) VALUES (?,?,?,?,?,?,?)";
  await db.run(iv,"v1","u1","blood_pressure",118,76,"mmHg",today);
  await db.run(iv,"v2","u1","heart_rate",68,null,"bpm",today);
  await db.run(iv,"v3","u1","weight",58,null,"kg",today);
  await db.run(iv,"v4","u1","spo2",98,null,"%",today);
  await db.run(iv,"v5","u1","bmi",22.1,null,"kg/m²",today);
  await db.run(iv,"v6","u2","blood_pressure",125,82,"mmHg",today);
  await db.run(iv,"v7","u2","weight",78,null,"kg",today);
  await db.run(iv,"v8","u2","heart_rate",72,null,"bpm",today);

  // Goals
  const ig = "INSERT INTO goals (id, user_id, type, title, target_value, current_value, unit, start_date, end_date) VALUES (?,?,?,?,?,?,?,?,?)";
  await db.run(ig,"g1","u1","steps","Daily Steps Goal",10000,8432,"steps","2026-04-01","2026-04-30");
  await db.run(ig,"g2","u1","weight","Weight Loss Goal",55,58,"kg","2026-04-01","2026-06-30");
  await db.run(ig,"g3","u1","water","Daily Hydration",2500,1250,"ml","2026-04-01","2026-04-30");
  await db.run(ig,"g4","u2","calories","Calorie Burn Goal",500,380,"kcal","2026-04-01","2026-04-30");
  await db.run(ig,"g5","u2","sleep","Sleep Duration Goal",8,7.5,"hours","2026-04-01","2026-04-30");

  // Appointments
  await db.run("INSERT INTO appointments (id, patient_id, doctor_id, date, time, type, status, notes) VALUES (?,?,?,?,?,?,?,?)","ap1","u1","d1","2026-04-10","10:00","consultation","scheduled","Follow-up on blood pressure");
  await db.run("INSERT INTO appointments (id, patient_id, doctor_id, date, time, type, status, notes) VALUES (?,?,?,?,?,?,?,?)","ap2","u1","d1","2026-04-15","14:30","check-up","scheduled","Monthly heart review");
  await db.run("INSERT INTO appointments (id, patient_id, doctor_id, date, time, type, status, notes) VALUES (?,?,?,?,?,?,?,?)","ap3","u2","d1","2026-04-08","11:00","consultation","completed","Weight management");

  // Steps
  await db.run("INSERT INTO step_logs (id, user_id, steps, distance_km, flights_climbed, standing_hours, exercise_minutes, calories_active, date) VALUES (?,?,?,?,?,?,?,?,?)","stp1","u1",8432,5.7,4,10,45,320,today);
  await db.run("INSERT INTO step_logs (id, user_id, steps, distance_km, flights_climbed, standing_hours, exercise_minutes, calories_active, date) VALUES (?,?,?,?,?,?,?,?,?)","stp2","u1",9211,6.2,6,11,55,380,yesterday);
  await db.run("INSERT INTO step_logs (id, user_id, steps, distance_km, flights_climbed, standing_hours, exercise_minutes, calories_active, date) VALUES (?,?,?,?,?,?,?,?,?)","stp3","u2",11200,7.5,8,12,60,450,today);

  // Feature toggles
  const ift = "INSERT OR IGNORE INTO feature_toggles (id, name, display_name, description, is_enabled) VALUES (?,?,?,?,?)";
  await db.run(ift,"ft1","activity_tracking","Activity Tracking","Log workouts and activities",1);
  await db.run(ift,"ft2","nutrition_tracking","Nutrition Tracking","Log meals and calories",1);
  await db.run(ift,"ft3","sleep_tracking","Sleep Tracking","Track sleep patterns",1);
  await db.run(ift,"ft4","vitals_monitoring","Vitals Monitoring","Track BP, heart rate, SpO2",1);
  await db.run(ift,"ft5","ai_suggestions","AI Suggestions","AI-powered health recommendations",1);
  await db.run(ift,"ft6","device_integration","Device Integration","Apple Watch / Google Fit sync",1);
  await db.run(ift,"ft7","doctor_module","Doctor Connect","Patient-doctor connectivity",1);
  await db.run(ift,"ft8","medical_reports","Medical Reports","Upload and share reports",1);
  await db.run(ift,"ft9","appointments","Appointments","Book doctor appointments",1);

  // Food database
  const ifd = "INSERT OR IGNORE INTO food_database (id, name, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g, sugar_per_100g, category) VALUES (?,?,?,?,?,?,?,?,?)";
  const foods: any[][] = [
    ["fd1","Apple",52,0.3,13.8,0.2,2.4,10.4,"fruits"],["fd2","Banana",89,1.1,22.8,0.3,2.6,12.2,"fruits"],
    ["fd3","Orange",47,0.9,11.8,0.1,2.4,9.4,"fruits"],["fd4","Chicken breast",165,31,0,3.6,0,0,"protein"],
    ["fd5","Egg",155,13,1.1,11,0,1.1,"protein"],["fd6","Almonds",579,21,22,50,12.5,4.4,"nuts"],
    ["fd7","White rice",130,2.7,28,0.3,0.4,0,"grains"],["fd8","Brown rice",112,2.6,23,0.9,1.8,0,"grains"],
    ["fd9","Oats",389,17,66,7,11,0,"grains"],["fd10","Whole wheat bread",247,13,41,3.4,7,5,"grains"],
    ["fd11","Milk",61,3.2,4.8,3.3,0,5,"dairy"],["fd12","Paneer",265,18,1.2,21,0,1.2,"dairy"],
    ["fd13","Yogurt",59,3.5,3.6,3.3,0,3.2,"dairy"],["fd14","Dal lentils",116,9,20,0.4,8,1.8,"legumes"],
    ["fd15","Chickpeas",164,8.9,27.4,2.6,7.6,4.8,"legumes"],["fd16","Spinach",23,2.9,3.6,0.4,2.2,0.4,"vegetables"],
    ["fd17","Broccoli",34,2.8,6.6,0.4,2.6,1.7,"vegetables"],["fd18","Carrot",41,0.9,9.6,0.2,2.8,4.7,"vegetables"],
    ["fd19","Potato",77,2,17.5,0.1,2.2,0.8,"vegetables"],["fd20","Tomato",18,0.9,3.9,0.2,1.2,2.6,"vegetables"],
    ["fd21","Salmon",208,20,0,13,0,0,"protein"],["fd22","Tuna",132,29,0,1,0,0,"protein"],
    ["fd23","Chapati",297,9,59,3.7,3.5,0,"grains"],["fd24","Idli",58,2.2,10.9,0.5,0.4,0.5,"grains"],
    ["fd25","Sambar",55,2.9,8.7,1.2,2.5,3.2,"legumes"],["fd26","Dal rice",180,7.5,35,2.5,5,1.5,"grains"],
    ["fd27","Butter",717,0.9,0.1,81,0,0.1,"dairy"],["fd28","Coffee black",2,0.3,0,0,0,0,"beverages"],
    ["fd29","Green tea",1,0.2,0.2,0,0,0,"beverages"],["fd30","Mango",60,0.8,15,0.4,1.6,13.7,"fruits"],
    ["fd31","Sweet potato",86,1.6,20.1,0.1,3,4.2,"vegetables"],["fd32","Greek yogurt",59,10,3.6,0.4,0,3.2,"dairy"],
    ["fd33","Peanut butter",588,25,20,50,6,9,"nuts"],["fd34","Pasta",131,5,25,1.1,1.8,0.6,"grains"],
    ["fd35","Pizza",266,11,33,10,2.3,3.6,"grains"],["fd36","Burger",295,17,24,14,1.3,5,"protein"],
  ];
  for (const f of foods) await db.run(ifd, ...f);

  // Notifications
  await db.run("INSERT INTO notifications (id, user_id, title, message, type, is_read) VALUES (?,?,?,?,?,?)","n1","u1","Appointment Reminder","You have an appointment with Dr. Kapoor on April 10 at 10:00 AM","reminder",0);
  await db.run("INSERT INTO notifications (id, user_id, title, message, type, is_read) VALUES (?,?,?,?,?,?)","n2","u1","Goal Achievement","You reached 80% of your daily steps goal! Keep going!","success",0);
  await db.run("INSERT INTO notifications (id, user_id, title, message, type, is_read) VALUES (?,?,?,?,?,?)","n3","u1","Water Reminder","Don't forget to stay hydrated! You've had only 1250ml today.","info",1);
  await db.run("INSERT INTO notifications (id, user_id, title, message, type, is_read) VALUES (?,?,?,?,?,?)","n4","u2","Doctor Connected","Dr. Kapoor has accepted your connection request.","success",0);
  await db.run("INSERT INTO notifications (id, user_id, title, message, type, is_read) VALUES (?,?,?,?,?,?)","n5","d1","New Patient Request","Rohan Mehta has sent you a connection request.","info",0);

  // Chat messages
  const icm = "INSERT INTO messages (id, room_id, sender_id, receiver_id, content, type, is_read, created_at) VALUES (?,?,?,?,?,?,?,?)";
  await db.run(icm,"msg1","u1_d1","u1","d1","Hello Dr. Kapoor, I wanted to share my recent blood pressure readings.","text",1,"2026-04-01 09:00:00");
  await db.run(icm,"msg2","u1_d1","d1","u1","Good morning Priya! Please share the readings and I will review them.","text",1,"2026-04-01 09:05:00");
  await db.run(icm,"msg3","u1_d1","u1","d1","My BP was 118/76 this morning. Is this normal?","text",1,"2026-04-01 09:08:00");
  await db.run(icm,"msg4","u1_d1","d1","u1","That is a perfectly normal reading! Keep monitoring daily.","text",0,"2026-04-01 09:15:00");

  console.log("✅ Database seeded successfully");
}
