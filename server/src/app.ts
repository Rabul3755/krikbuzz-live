
import express from "express";
import cors from "cors";
import healthRouter from "./routes/health.routes";
import authRouter from "./routes/auth.routes";
import simulatorRouter from "./routes/simulator.routes";
import matchRoutes from "./routes/match.routes";
import adminMatchRoutes from "./routes/adminMatch.routes";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
  })
);

app.use(express.json());

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/admin", simulatorRouter);
app.use("/api/matches", matchRoutes);
app.use("/api/admin", adminMatchRoutes);

export default app;
