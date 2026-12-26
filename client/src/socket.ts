
import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "./socket-events";

const SOCKET_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

export const socket = io(SOCKET_URL, {
  autoConnect: false,
}) as Socket<ServerToClientEvents, ClientToServerEvents>;

const matchRoomRefCounts = new Map<string, number>();

const getTotalSubscriptions = (): number => {
  let total = 0;

  for (const count of matchRoomRefCounts.values()) {
    total += count;
  }

  return total;
};

export const subscribeToMatchRoom = (
  matchId: string
): (() => void) => {
  const currentCount = matchRoomRefCounts.get(matchId) ?? 0;

  matchRoomRefCounts.set(matchId, currentCount + 1);

  const joinRoom = () => {
    socket.emit("match:join", matchId);
  };

  socket.on("connect", joinRoom);

  if (socket.connected) {
    joinRoom();
  } else {
    socket.connect();
  }

  let subscribed = true;

  return () => {
    if (!subscribed) return;
    subscribed = false;

    socket.off("connect", joinRoom);

    const count = (matchRoomRefCounts.get(matchId) ?? 1) - 1;

    if (count > 0) {
      matchRoomRefCounts.set(matchId, count);
    } else {
      matchRoomRefCounts.delete(matchId);

      if (socket.connected) {
        socket.emit("match:leave", matchId);
      }
    }

    if (getTotalSubscriptions() === 0) {
      socket.disconnect();
    }
  };
};
