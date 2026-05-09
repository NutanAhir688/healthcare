import express from "express";
import cors from "cors";
import helmet from "helmet";
import { createServer } from "http";
import { Server as SocketServer } from "socket.io";
import dotenv from "dotenv";
import path from "path";
import { initDatabase } from "./db/migrate";
import { seedDatabase } from "./db/seed";

dotenv.config();

// Routes
import authRoutes from "./routes/auth";
import userRoutes from "./routes/users";
import activityRoutes from "./routes/activities";
import mealRoutes from "./routes/meals";
import waterRoutes from "./routes/water";
import sleepRoutes from "./routes/sleep";
import vitalsRoutes from "./routes/vitals";
import goalsRoutes from "./routes/goals";
import appointmentsRoutes from "./routes/appointments";
import reportsRoutes from "./routes/reports";
import doctorRoutes from "./routes/doctor";
import adminRoutes from "./routes/admin";
import aiRoutes from "./routes/ai";
import notificationsRoutes from "./routes/notifications";
import chatRoutes from "./routes/chat";
import dashboardRoutes from "./routes/dashboard";

const app = express();
const httpServer = createServer(app);

export const io = new SocketServer(httpServer, {
  cors: { origin: process.env.FRONTEND_URL || "http://localhost:8080", credentials: true },
});

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:8080",
  credentials: true,
  methods: ["GET","POST","PUT","PATCH","DELETE","OPTIONS"],
  allowedHeaders: ["Content-Type","Authorization"],
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/meals", mealRoutes);
app.use("/api/water", waterRoutes);
app.use("/api/sleep", sleepRoutes);
app.use("/api/vitals", vitalsRoutes);
app.use("/api/goals", goalsRoutes);
app.use("/api/appointments", appointmentsRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.get("/api/health", (_, res) => res.json({ status: "ok", time: new Date().toISOString() }));

const connectedUsers = new Map<string, string>();
io.on("connection", (socket) => {
  socket.on("register", (userId: string) => {
    connectedUsers.set(userId, socket.id);
    socket.join(`user:${userId}`);
  });
  socket.on("joinRoom", (roomId: string) => socket.join(roomId));
  socket.on("sendMessage", (data: { roomId: string; message: any }) => {
    io.to(data.roomId).emit("newMessage", data.message);
  });
  socket.on("disconnect", () => {
    connectedUsers.forEach((sid, uid) => { if (sid === socket.id) connectedUsers.delete(uid); });
  });
});

export function notifyUser(userId: string, notification: any) {
  io.to(`user:${userId}`).emit("notification", notification);
}

const PORT = process.env.PORT || 3001;

async function start() {
  try {
    await initDatabase();
    await seedDatabase();
    httpServer.listen(PORT, () => {
      console.log(`✅ HealthTrack Backend running at http://localhost:${PORT}`);
      console.log(`📋 API Docs: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

start();
