import type { Server as HttpServer, IncomingMessage } from "http";
import { WebSocket, WebSocketServer } from "ws";
import mongoose from "mongoose";
import Ball from "../models/ball.model";
import { isOriginAllowed } from "../config/cors";
import { DEMO_MATCH_ID, DEMO_PUBLIC_ID } from "../constants/demoMatch";

interface BallMessage {
  type: "ball";
  seq: number;
  matchId: string;
  innings: number;
  overNumber: number;
  ballNumber: number;
  batter: string;
  bowler: string;
  batterRuns: number;
  extraRuns: number;
  extraType: string;
  totalRuns: number;
  isWicket: boolean;
  wicketType?: string;
  isLegalDelivery: boolean;
}
interface CommentaryMessage {
  type: "commentary";
  matchId: string;
  seq: number;
  innings: number;
  overNumber: number;
  ballNumber: number;
  commentary: string;
}

interface ClientState {
  ws: WebSocket;
  matchId: string;
  publicMatchId: string;
  replaying: boolean;
  lastSentSeq: number;
  buffered: BallMessage[];
}
interface ConnectionInfo {
  internalMatchId: string;
  publicMatchId: string;
  since: number;
}

const connectionInfoBySocket = new WeakMap<WebSocket, ConnectionInfo>();

const clientsByMatch = new Map<string, Set<ClientState>>();

const getPublicMatchId = (internalMatchId: string): string => {
  if (internalMatchId === DEMO_MATCH_ID) {
    return DEMO_PUBLIC_ID;
  }

  return internalMatchId;
};

const resolveMatchId = (publicMatchId: string): string | undefined => {
  if (publicMatchId === DEMO_PUBLIC_ID) {
    return DEMO_MATCH_ID;
  }

  if (!mongoose.isValidObjectId(publicMatchId)) {
    return undefined;
  }

  return new mongoose.Types.ObjectId(publicMatchId).toHexString();
};


const sendMessage = (client: ClientState, message: BallMessage): boolean => {
  if (client.ws.readyState !== WebSocket.OPEN) {
    return false;
  }

  try {
    client.ws.send(JSON.stringify(message));
    return true;
  } catch (error) {
    console.error("WebSocket send failed:", error);
    return false;
  }
};


const toBallMessage = (
  ball: Record<string, unknown>,
  publicMatchId: string,
): BallMessage => {
  const sequence = Number(ball.sequence);

  return {
    type: "ball",
    seq: sequence,
    matchId: publicMatchId,
    innings: Number(ball.innings),
    overNumber: Number(ball.overNumber),
    ballNumber: Number(ball.ballNumber),
    batter: String(ball.batter),
    bowler: String(ball.bowler),
    batterRuns: Number(ball.batterRuns),
    extraRuns: Number(ball.extraRuns),
    extraType: String(ball.extraType),
    totalRuns: Number(ball.totalRuns),
    isWicket: Boolean(ball.isWicket),
    ...(ball.wicketType ? { wicketType: String(ball.wicketType) } : {}),
    isLegalDelivery: Boolean(ball.isLegalDelivery),
  };
};

export const broadcastWebSocketCommentary = (
  internalMatchId: string,
  payload: Omit<CommentaryMessage, "type" | "matchId" | "seq"> & {
    matchId: string;
    sequence: number;
  },
): void => {
  const clients = clientsByMatch.get(internalMatchId);

  if (!clients || clients.size === 0) {
    return;
  }

  const message: CommentaryMessage = {
    type: "commentary",
    matchId: getPublicMatchId(internalMatchId),
    seq: payload.sequence,
    innings: payload.innings,
    overNumber: payload.overNumber,
    ballNumber: payload.ballNumber,
    commentary: payload.commentary,
  };

  for (const client of clients) {
    if (client.ws.readyState !== WebSocket.OPEN) {
      continue;
    }

    client.ws.send(JSON.stringify(message));
  }
};
const addClient = (client: ClientState): void => {
  let clients = clientsByMatch.get(client.matchId);

  if (!clients) {
    clients = new Set<ClientState>();
    clientsByMatch.set(client.matchId, clients);
  }

  clients.add(client);
};

const removeClient = (client: ClientState): void => {
  const clients = clientsByMatch.get(client.matchId);

  if (!clients) {
    return;
  }

  clients.delete(client);

  if (clients.size === 0) {
    clientsByMatch.delete(client.matchId);
  }
};


const replayMissedBalls = async (client: ClientState): Promise<void> => {
  const missedBalls = await Ball.find({
    matchId: new mongoose.Types.ObjectId(client.matchId),
    sequence: { $gt: client.lastSentSeq },
  })
    .sort({ sequence: 1 })
    .lean();

  // Replay persisted balls in sequence order.
  for (const ball of missedBalls) {
    if (client.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    const message = toBallMessage(
      ball as unknown as Record<string, unknown>,
      client.publicMatchId,
    );

    if (message.seq <= client.lastSentSeq) {
      continue;
    }

    // Ensure no missing sequence during replay.
    if (message.seq !== client.lastSentSeq + 1) {
      throw new Error(
        `Replay sequence gap: expected ${client.lastSentSeq + 1}, received ${message.seq}`,
      );
    }

    if (!sendMessage(client, message)) {
      return;
    }

    client.lastSentSeq = message.seq;
  }

  // Drain live events buffered during database replay.
  while (client.buffered.length > 0) {
    if (client.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    client.buffered.sort((a, b) => a.seq - b.seq);

    const pending = client.buffered;
    client.buffered = [];

    for (const message of pending) {
      if (message.seq <= client.lastSentSeq) {
        continue;
      }

      // Detect gaps before sending buffered live events.
      if (message.seq !== client.lastSentSeq + 1) {
        throw new Error(
          `Buffered sequence gap: expected ${client.lastSentSeq + 1}, received ${message.seq}`,
        );
      }

      if (!sendMessage(client, message)) {
        client.buffered.unshift(message);
        return;
      }

      client.lastSentSeq = message.seq;
    }
  }

  client.replaying = false;
};


export const broadcastWebSocketBall = (
  internalMatchId: string,
  ball: Record<string, unknown>,
): void => {
  const clients = clientsByMatch.get(internalMatchId);

  if (!clients || clients.size === 0) {
    return;
  }

  const publicMatchId = getPublicMatchId(internalMatchId);
  const message = toBallMessage(ball, publicMatchId);

  for (const client of clients) {
    if (client.ws.readyState !== WebSocket.OPEN) {
      continue;
    }

    if (client.replaying) {
      client.buffered.push(message);
      continue;
    }

    if (message.seq <= client.lastSentSeq) {
      continue;
    }

  
if (!sendMessage(client, message)) {
  continue;
}

client.lastSentSeq = message.seq;

  }
};

const rejectUpgrade = (
  socket: import("stream").Duplex,
  status: number,
  message: string,
): void => {
  socket.write(
    `HTTP/1.1 ${status} ${message}\r\n` + "Connection: close\r\n\r\n",
  );

  socket.destroy();
};

export const initializeWebSocket = (httpServer: HttpServer): void => {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (request: IncomingMessage, socket, head) => {
    let url: URL;

    try {
      url = new URL(request.url ?? "/", "http://localhost");
    } catch {
      rejectUpgrade(socket, 400, "Bad Request");
      return;
    }

    // Let other upgrade handlers, such as Socket.IO, handle their paths.
    if (url.pathname !== "/ws") {
      return;
    }

    const origin =
      typeof request.headers.origin === "string"
        ? request.headers.origin
        : undefined;

    if (!isOriginAllowed(origin)) {
      rejectUpgrade(socket, 403, "Forbidden");
      return;
    }

    const publicMatchId = url.searchParams.get("matchId");
    const sinceParam = url.searchParams.get("since") ?? "0";
    const since = Number(sinceParam);

    if (!publicMatchId || !Number.isSafeInteger(since) || since < 0) {
      rejectUpgrade(socket, 400, "Invalid matchId or since");
      return;
    }

    const internalMatchId = resolveMatchId(publicMatchId);

    if (!internalMatchId) {
      rejectUpgrade(socket, 400, "Invalid matchId");
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      connectionInfoBySocket.set(ws, {
        internalMatchId,
        publicMatchId,
        since,
      });

      wss.emit("connection", ws, request);
    });
  });

  wss.on("connection", (ws: WebSocket, _request: IncomingMessage) => {
    const connectionInfo = connectionInfoBySocket.get(ws);

    if (!connectionInfo) {
      ws.close(1008, "Missing connection information");
      return;
    }

    const client: ClientState = {
      ws,
      matchId: connectionInfo.internalMatchId,
      publicMatchId: connectionInfo.publicMatchId,
      replaying: true,
      lastSentSeq: connectionInfo.since,
      buffered: [],
    };

    addClient(client);

    ws.on("close", () => {
      removeClient(client);
    });

    ws.on("error", (error) => {
      console.error("WebSocket client error:", error);
      removeClient(client);
    });

    void replayMissedBalls(client).catch((error: unknown) => {
      console.error("WebSocket replay error:", error);

      if (ws.readyState === WebSocket.OPEN) {
        ws.close(1011, "Replay failed");
      }

      removeClient(client);
    });

    console.log(
      `WebSocket connected to ${connectionInfo.publicMatchId} since seq ${connectionInfo.since}`,
    );
  });

  console.log("Standard WebSocket endpoint initialized at /ws");
};
