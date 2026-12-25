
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

type BallHandler = (ball: WebSocketBallMessage) => void;
type StatusHandler = (status: "connecting" | "connected" | "disconnected") => void;

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

const MAX_RECONNECT_DELAY = 10000;

export const createMatchWebSocket = (
  matchId: string,
  onBall: BallHandler,
  onStatus?: StatusHandler,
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
    ws = new WebSocket(
      `${wsUrl}/ws?matchId=${encodeURIComponent(matchId)}&since=${lastSeq}`,
    );

ws.onopen = () => {
  console.log(`[KrikBuzz WS] Connected: ${wsUrl}/ws`);
  reconnectDelay = 1000;
  onStatus?.("connected");
};

ws.onmessage = (event: MessageEvent<string>) => {
  console.log("[KrikBuzz WS] Raw message:", event.data);

  try {
    const message = JSON.parse(event.data) as WebSocketBallMessage;

    if (
      message.type !== "ball" ||
      message.matchId !== matchId ||
      !Number.isSafeInteger(message.seq) ||
      message.seq <= lastSeq
    ) {
      console.warn("[KrikBuzz WS] Message rejected:", message);
      return;
    }

    lastSeq = message.seq;
    onBall(message);
  } catch (error) {
    console.error("[KrikBuzz WS] Invalid message:", error);
  }
};

ws.onerror = (event) => {
  console.error("[KrikBuzz WS] Connection error:", event);
};

ws.onclose = (event) => {
  console.warn(
    `[KrikBuzz WS] Closed. Code: ${event.code}, Reason: ${event.reason}`,
  );

  if (stopped) return;

  onStatus?.("disconnected");

  reconnectTimer = setTimeout(connect, reconnectDelay);

  reconnectDelay = Math.min(
    reconnectDelay * 2,
    MAX_RECONNECT_DELAY,
  );
};
  };

  connect();

  return {
    disconnect: () => {
      stopped = true;

      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }

      ws?.close();
      ws = null;
    },
    getLastSequence: () => lastSeq,
  };
};
