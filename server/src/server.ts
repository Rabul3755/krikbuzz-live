
import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import connectDB from "./config/db";
import { createServer } from "http";
import { initializeWebSocket } from "./socket/webSocket";

const PORT = process.env.PORT || 5000;

const httpServer = createServer(app);

initializeWebSocket(httpServer);

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    httpServer.listen(PORT, () => {
      console.log(`KrikBuzz Live server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
  }
};

startServer();
