
import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import connectDB from "./config/db";
import { createServer } from "http";
import { initializeSocket } from "./socket/socket";
import { initializeWebSocket } from "./socket/webSocket";
import {
  ensureDemoMatch,
  startDemoSimulator,
} from "./services/demoSimulator";

const PORT = process.env.PORT || 5000;

const httpServer = createServer(app);

// Initialize both real-time systems.
initializeSocket(httpServer);
initializeWebSocket(httpServer);

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    await ensureDemoMatch();

    startDemoSimulator();

    httpServer.listen(PORT, () => {
      console.log(`KrikBuzz Live server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
  }
};

startServer();
