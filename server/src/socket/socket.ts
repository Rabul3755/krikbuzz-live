import { Server } from "socket.io";
import { Server as HttpServer } from "http";
import mongoose from "mongoose";
import Match from "../models/match.model";
import { isOriginAllowed } from "../config/cors";
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from "./events";

let io: Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export const initializeSocket = (
  httpServer: HttpServer
): Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
> => {
  io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(httpServer, {
    cors: {
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not allowed by CORS"));
      },
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on("match:join", async (matchId: string) => {
      if (typeof matchId !== "string" || !mongoose.isValidObjectId(matchId)) {
        socket.emit("match:error", {
          message: "Invalid match ID",
        });
        return;
      }

      const matchExists = await Match.exists({ _id: matchId });
      if (!matchExists) {
        socket.emit("match:error", {
          message: "Match not found",
        });
        return;
      }

      const roomName = `match:${matchId}`;

      await socket.join(roomName);

      socket.emit("match:joined", {
        matchId,
        message: "Joined match room successfully",
      });

      console.log(`${socket.id} joined ${roomName}`);
    });

    socket.on("match:leave", async (matchId: string) => {
      if (typeof matchId !== "string" || !mongoose.isValidObjectId(matchId)) {
        return;
      }

      await socket.leave(`match:${matchId}`);

      console.log(`${socket.id} left match:${matchId}`);
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = (): Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
> => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized");
  }

  return io;
};