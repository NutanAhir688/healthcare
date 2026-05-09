import { Router } from "express";
import { getDb } from "../db/migrate";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = Router();

// GET /api/ai/suggestions
router.get("/suggestions", authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const today = new Date().toISOString().split("T")[0];
    const db = await getDb();
    const suggestions: Array<{ category: string; title: string; description: string; priority: "high" | "medium" | "low"; icon: string }> = [];

    const [waterToday, activityToday, lastSleep, user, latestBP, latestSpO2, latestHR, caloriesIn, caloriesOut] = await Promise.all([
      db.get("SELECT SUM(amount_ml) as total FROM water_logs WHERE user_id = ? AND date = ?", userId, today) as Promise<any>,
      db.get("SELECT SUM(duration_minutes) as total FROM activities WHERE user_id = ? AND date = ?", userId, today) as Promise<any>,
      db.get("SELECT duration_hours, quality_score FROM sleep_logs WHERE user_id = ? ORDER BY date DESC LIMIT 1", userId) as Promise<any>,
      db.get("SELECT weight, height, gender, date_of_birth FROM users WHERE id = ?", userId) as Promise<any>,
      db.get("SELECT value1, value2 FROM vital_measurements WHERE user_id = ? AND type = 'blood_pressure' ORDER BY date DESC LIMIT 1", userId) as Promise<any>,
      db.get("SELECT value1 FROM vital_measurements WHERE user_id = ? AND type = 'spo2' ORDER BY date DESC LIMIT 1", userId) as Promise<any>,
      db.get("SELECT value1 FROM vital_measurements WHERE user_id = ? AND type = 'heart_rate' ORDER BY date DESC LIMIT 1", userId) as Promise<any>,
      db.get("SELECT SUM(calories) as total FROM meals WHERE user_id = ? AND date = ?", userId, today) as Promise<any>,
      db.get("SELECT SUM(calories_burned) as total FROM activities WHERE user_id = ? AND date = ?", userId, today) as Promise<any>,
    ]);

    const waterMl = waterToday?.total || 0;
    const actMin = activityToday?.total || 0;

    // Water
    if (waterMl < 1000) suggestions.push({ category: "Hydration", title: "Critical: Low Water Intake", description: `Only ${waterMl}ml consumed today. You need at least 2500ml. Dehydration affects energy, focus and kidney health.`, priority: "high", icon: "💧" });
    else if (waterMl < 2000) suggestions.push({ category: "Hydration", title: "Increase Water Intake", description: `At ${waterMl}ml — almost there! Aim for 2500ml daily to stay fully hydrated.`, priority: "medium", icon: "💧" });
    else suggestions.push({ category: "Achievement", title: "Hydration Goal Reached! 🎉", description: `Excellent! You've had ${waterMl}ml of water today. Your kidneys thank you!`, priority: "low", icon: "🏅" });

    // Exercise
    if (actMin === 0) suggestions.push({ category: "Exercise", title: "No Exercise Logged Today", description: "Even a 20-minute walk provides significant cardiovascular benefits. Try to move today!", priority: "high", icon: "🏃" });
    else if (actMin < 30) suggestions.push({ category: "Exercise", title: "Keep Moving!", description: `${actMin} min done. WHO recommends 150+ minutes/week. A short walk or yoga session can help.`, priority: "medium", icon: "🏃" });
    else suggestions.push({ category: "Achievement", title: "Active Today! 💪", description: `Great job — ${actMin} mins of exercise logged. Stay consistent and your health will show it!`, priority: "low", icon: "🏆" });

    // Sleep
    if (!lastSleep) {
      suggestions.push({ category: "Sleep", title: "Start Tracking Sleep", description: "Log your sleep to get personalized insight on your rest patterns and recovery.", priority: "low", icon: "🌙" });
    } else if (lastSleep.duration_hours < 6) {
      suggestions.push({ category: "Sleep", title: "Sleep Deprivation Detected", description: `Last recorded sleep: ${lastSleep.duration_hours}h. Adults need 7-9h/night. Chronic sleep loss affects immunity, mood and metabolism.`, priority: "high", icon: "😴" });
    } else if (lastSleep.quality_score < 3) {
      suggestions.push({ category: "Sleep", title: "Poor Sleep Quality", description: "Your recent sleep quality score is below average. Try limiting screens 1h before bed and maintaining a consistent schedule.", priority: "medium", icon: "🌙" });
    }

    // BMI
    if (user?.weight && user?.height) {
      const bmi = user.weight / Math.pow(user.height / 100, 2);
      if (bmi >= 30) suggestions.push({ category: "Weight", title: "BMI Obese Range", description: `Your BMI is ${bmi.toFixed(1)} (Obese). Even a 5-10% weight reduction significantly reduces health risks. Consider consulting a nutritionist.`, priority: "high", icon: "⚖️" });
      else if (bmi >= 25) suggestions.push({ category: "Weight", title: "BMI Overweight", description: `Your BMI is ${bmi.toFixed(1)} (Overweight). Regular exercise and portion control can help reach a healthy range.`, priority: "medium", icon: "⚖️" });
      else if (bmi < 18.5) suggestions.push({ category: "Weight", title: "BMI Underweight", description: `Your BMI is ${bmi.toFixed(1)}. Focus on nutrient-dense foods and consult a dietitian for a healthy weight gain plan.`, priority: "medium", icon: "⚖️" });
    }

    // Blood pressure
    if (latestBP) {
      if (latestBP.value1 > 140 || latestBP.value2 > 90) suggestions.push({ category: "Vitals", title: "High Blood Pressure Alert ⚠️", description: `BP: ${latestBP.value1}/${latestBP.value2} mmHg is Stage 2 Hypertension. Reduce sodium, limit caffeine and consult your doctor urgently.`, priority: "high", icon: "❤️" });
      else if (latestBP.value1 > 130 || latestBP.value2 > 80) suggestions.push({ category: "Vitals", title: "Elevated Blood Pressure", description: `BP: ${latestBP.value1}/${latestBP.value2} mmHg — Stage 1 Hypertension. Monitor regularly and reduce stress.`, priority: "medium", icon: "❤️" });
    }

    // SpO2
    if (latestSpO2 && latestSpO2.value1 < 95) suggestions.push({ category: "Vitals", title: "Low Oxygen Saturation ⚠️", description: `SpO2: ${latestSpO2.value1}%. Normal is 95-100%. If you feel breathless, seek medical attention immediately.`, priority: "high", icon: "🫁" });

    // Heart rate
    if (latestHR) {
      if (latestHR.value1 > 100) suggestions.push({ category: "Vitals", title: "Elevated Resting Heart Rate", description: `Resting HR: ${latestHR.value1} bpm (normal: 60-100). Stay hydrated, reduce caffeine and check with your doctor if persistent.`, priority: "medium", icon: "💓" });
      else if (latestHR.value1 < 50) suggestions.push({ category: "Vitals", title: "Low Resting Heart Rate", description: `Resting HR: ${latestHR.value1} bpm. If you feel dizzy or fatigued, consult a cardiologist.`, priority: "medium", icon: "💓" });
    }

    // Calorie balance
    const net = (caloriesIn?.total || 0) - (caloriesOut?.total || 0);
    if (net > 800) suggestions.push({ category: "Nutrition", title: "High Calorie Surplus", description: `+${Math.round(net)} kcal surplus today. Consider an evening walk or lighter dinner to balance.`, priority: "low", icon: "🍎" });
    else if (net < -500) suggestions.push({ category: "Nutrition", title: "Large Calorie Deficit", description: `You're in a ${Math.abs(Math.round(net))} kcal deficit. Ensure you're eating enough to fuel your body and metabolism.`, priority: "medium", icon: "🥗" });

    if (suggestions.length === 0) suggestions.push({ category: "General", title: "Everything Looks Great! ✅", description: "All your health metrics look excellent today. Keep up your healthy habits!", priority: "low", icon: "🌟" });

    return res.json(suggestions.sort((a, b) => { const order = { high: 0, medium: 1, low: 2 }; return order[a.priority] - order[b.priority]; }));
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});

export default router;
