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

const joinVersions = new WeakMap<object, Map<string, number>>();

const getJoinVersions = (socket: object): Map<string, number> => {
  let versions = joinVersions.get(socket);
  if (!versions) {
    versions = new Map();
    joinVersions.set(socket, versions);
  }
  return versions;
};

const normalizeMatchId = (matchId: unknown): string | undefined => {
  if (typeof matchId !== "string" || !mongoose.isValidObjectId(matchId)) {
    return undefined;
  }
  return new mongoose.Types.ObjectId(matchId).toHexString();
};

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
    allowRequest(req, callback) {
      const origin =
        typeof req.headers.origin === "string"
          ? req.headers.origin
          : undefined;
      if (isOriginAllowed(origin)) {
        callback(null, true);
        return;
      }
      callback("Origin not allowed", false);
    },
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
      const canonicalMatchId = normalizeMatchId(matchId);
      if (!canonicalMatchId) {
        socket.emit("match:error", {
          message: "Invalid match ID",
        });
        return;
      }

      const versions = getJoinVersions(socket);
      const version = (versions.get(canonicalMatchId) ?? 0) + 1;
      versions.set(canonicalMatchId, version);

      const match = await Match.findById(canonicalMatchId).select("_id");
      if (
        !match ||
        versions.get(canonicalMatchId) !== version ||
        socket.disconnected
      ) {
        socket.emit("match:error", {
          message: match ? "Join cancelled" : "Match not found",
        });
        return;
      }

      const roomName = `match:${canonicalMatchId}`;

      await socket.join(roomName);

      if (versions.get(canonicalMatchId) !== version) {
        await socket.leave(roomName);
        return;
      }

      socket.emit("match:joined", {
        matchId: canonicalMatchId,
        message: "Joined match room successfully",
      });

      console.log(`${socket.id} joined ${roomName}`);
    });

    socket.on("match:leave", async (matchId: string) => {
      const canonicalMatchId = normalizeMatchId(matchId);
      if (!canonicalMatchId) {
        return;
      }

      const versions = getJoinVersions(socket);
      versions.set(canonicalMatchId, (versions.get(canonicalMatchId) ?? 0) + 1);
      await socket.leave(`match:${canonicalMatchId}`);

      console.log(`${socket.id} left match:${canonicalMatchId}`);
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