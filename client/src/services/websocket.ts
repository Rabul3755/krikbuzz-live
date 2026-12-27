
export interface WebSocketBallMessage {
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

export interface WebSocketCommentaryMessage {
  type: "commentary";
  matchId: string;
  commentary: string;
}

type WebSocketServerMessage =
  | WebSocketBallMessage
  | WebSocketCommentaryMessage;

type BallHandler = (ball: WebSocketBallMessage) => void;

type StatusHandler = (
  status: "connecting" | "connected" | "disconnected"
) => void;

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

const MAX_RECONNECT_DELAY = 10000;

export const createMatchWebSocket = (
  matchId: string,
  onBall: BallHandler,
  onStatus?: StatusHandler
) => {
  let ws: WebSocket | null = null;
  let lastSeq = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let reconnectDelay = 1000;
  let stopped = false;

  const connect = () => {
    if (stopped) return;

    onStatus?.("connecting");

    const wsUrl = SERVER_URL.replace(/^http/, "ws");

    const connection = new WebSocket(
      `${wsUrl}/ws?matchId=${encodeURIComponent(matchId)}&since=${lastSeq}`
    );

    ws = connection;

    connection.onopen = () => {
      if (ws !== connection || stopped) return;

      console.log(
        `[WebSocket] Connected to match ${matchId}, lastSeq=${lastSeq}`
      );

      reconnectDelay = 1000;
      onStatus?.("connected");
    };

    connection.onmessage = (event: MessageEvent<string>) => {
      if (ws !== connection || stopped) return;

      try {
        const message = JSON.parse(
          event.data
        ) as WebSocketServerMessage;

        if (message.matchId !== matchId) {
          console.warn("[WebSocket] Message for another match ignored:", message);
          return;
        }

        // AI commentary is not a ball delivery.
        // It should not affect the ball sequence.
        if (message.type === "commentary") {
          console.log("[WebSocket] AI commentary received:", message.commentary);
          return;
        }

if (
  message.type !== "ball" ||
  !Number.isSafeInteger(message.seq) ||
  message.seq <= 0
) {
  console.warn("[WebSocket] Invalid ball message received:", message);
  return;
}

        // Ignore duplicate or old deliveries.
        if (message.seq <= lastSeq) {
          console.warn(
            `[WebSocket] Duplicate/old sequence ignored: ${message.seq}, lastSeq=${lastSeq}`
          );
          return;
        }

        // Detect missing deliveries.
        if (message.seq !== lastSeq + 1) {
          console.error(
            `[WebSocket] Sequence gap detected! Expected ${
              lastSeq + 1
            }, received ${message.seq}. Reconnecting for replay.`
          );

          // Do not advance lastSeq.
          // Reconnect using the last valid sequence so the server
          // can replay the missing deliveries.
          connection.close();
          return;
        }

        // Advance only after sequence continuity is confirmed.
        lastSeq = message.seq;

        onBall(message);
      } catch (error) {
        console.error("[WebSocket] Failed to parse message:", error);
      }
    };

    connection.onerror = (error) => {
      console.error("[WebSocket] Connection error:", error);
    };

    connection.onclose = () => {
      if (ws !== connection || stopped) return;

      console.warn(
        `[WebSocket] Disconnected from match ${matchId}. Reconnecting...`
      );

      onStatus?.("disconnected");

      reconnectTimer = setTimeout(() => {
        connect();
      }, reconnectDelay);

      reconnectDelay = Math.min(
        reconnectDelay * 2,
        MAX_RECONNECT_DELAY
      );
    };
  };

  connect();

  return {
    disconnect: () => {
      stopped = true;

      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }

      ws?.close();
      ws = null;
    },

    getLastSequence: () => lastSeq,
  };
};
