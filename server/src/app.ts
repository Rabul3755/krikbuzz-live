
import "dotenv/config";
import express from "express";
import cors from "cors";
import healthRouter from "./routes/health.routes";
import authRouter from "./routes/auth.routes";
import simulatorRouter from "./routes/simulator.routes";
import matchRoutes from "./routes/match.routes";
import adminMatchRoutes from "./routes/adminMatch.routes";
import { getAllowedOrigins } from "./config/cors";
import predictionRouter from "./routes/prediction.routes";
import askMatchRouter from "./routes/askMatch.routes";
import chatRoutes from "./routes/chat.routes";

const app = express();


const allowedOrigins = getAllowedOrigins();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origin not allowed by CORS"));
    },
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/admin", simulatorRouter);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", askMatchRouter);
app.use("/api/admin", adminMatchRoutes);
app.use("/api", predictionRouter);
app.use("/api/matches", chatRoutes);

export default app;
