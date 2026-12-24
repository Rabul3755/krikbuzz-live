
import "dotenv/config";

import http from "http";
import app from "./app";
import connectDB from "./config/db";
import { initializeSocket } from "./socket/socket";

const PORT = process.env.PORT || 5000;

const startServer = async (): Promise<void> => {
  try {
    // 1. Connect to MongoDB first
    await connectDB();

    // 2. Create HTTP server
    const httpServer = http.createServer(app);

    // 3. Initialize Socket.IO
    initializeSocket(httpServer);

    // 4. Start server
    httpServer.listen(PORT, () => {
      console.log(`KrikBuzz Live server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

void startServer();
