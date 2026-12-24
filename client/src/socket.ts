import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "./socket-events";

const SOCKET_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

export const socket = io(SOCKET_URL, {
  autoConnect: false,
}) as Socket<ServerToClientEvents, ClientToServerEvents>;

const matchRoomRefCounts = new Map<string, number>();

export const subscribeToMatchRoom = (matchId: string): (() => void) => {
  matchRoomRefCounts.set(
    matchId,
    (matchRoomRefCounts.get(matchId) ?? 0) + 1
  );

  const join = () => socket.emit("match:join", matchId);
  if (socket.connected) {
    join();
  } else {
    socket.once("connect", join);
  }

  let subscribed = true;
  return () => {
    if (!subscribed) return;
    subscribed = false;
    socket.off("connect", join);

    const count = (matchRoomRefCounts.get(matchId) ?? 1) - 1;
    if (count > 0) {
      matchRoomRefCounts.set(matchId, count);
      return;
    }

    matchRoomRefCounts.delete(matchId);
    if (socket.connected) {
      socket.emit("match:leave", matchId);
    }
  };
};