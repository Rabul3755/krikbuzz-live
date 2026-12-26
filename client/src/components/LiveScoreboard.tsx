
import { useEffect, useState } from "react";
import { socket, subscribeToMatchRoom } from "../socket";
import { createMatchWebSocket } from "../services/websocket";

interface Scoreboard {
  matchId: string;
  title: string;
  teamA: string;
  teamB: string;
  status: string;
  currentInnings: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  totalDeliveries: number;
}

interface CommentaryUpdate {
  matchId: string;
  commentary: string;
}

interface Props {
  matchId: string;
  initialScore: Scoreboard;
}

const formatOvers = (legalBalls: number) => {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
};

const LiveScoreboard = ({ matchId, initialScore }: Props) => {
  const [score, setScore] = useState(initialScore);

  const [wsStatus, setWsStatus] = useState<
    "connecting" | "connected" | "disconnected"
  >("connecting");

  const [lastBall, setLastBall] = useState<string>("Waiting for ball...");

  const [aiCommentary, setAiCommentary] = useState<string>(
    "Waiting for AI commentary...",
  );

  // WebSocket: Live ball feed
  useEffect(() => {
    const wsClient = createMatchWebSocket(
      matchId,
      (ball) => {
        setLastBall(
          `${ball.overNumber}.${ball.ballNumber} — ${ball.batterRuns} runs${
            ball.isWicket ? ", WICKET!" : ""
          }`,
        );
      },
      setWsStatus,
    );

    return () => {
      wsClient.disconnect();
    };
  }, [matchId]);

  // Socket.IO: Score updates, status updates, and AI commentary
  useEffect(() => {
    const serverUrl =
      import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

    let isActive = true;
    let requestInProgress = false;

    const fetchLatestScore = async () => {
      if (requestInProgress || !isActive) return;

      requestInProgress = true;

      try {
        const response = await fetch(
          `${serverUrl}/api/matches/${matchId}/scoreboard`,
        );

        if (!response.ok) {
          throw new Error("Failed to fetch scoreboard");
        }

        const data = (await response.json()) as {
          success: boolean;
          scoreboard: Scoreboard;
        };

        if (isActive && data.success && data.scoreboard) {
          setScore(data.scoreboard);
        }
      } catch (error) {
        if (isActive) {
          console.error("[KrikBuzz] Scoreboard refresh failed:", error);
        }
      } finally {
        requestInProgress = false;
      }
    };

    const handleScoreUpdate = (updatedScore: Scoreboard) => {
      if (updatedScore.matchId === matchId) {
        setScore(updatedScore);
      }
    };

    const handleStatusUpdate = (statusUpdate: {
      matchId: string;
      status: Scoreboard["status"];
    }) => {
      if (statusUpdate.matchId === matchId) {
        setScore((previous) => ({
          ...previous,
          status: statusUpdate.status,
        }));
      }
    };

    const handleCommentaryUpdate = (payload: CommentaryUpdate) => {
      if (payload.matchId === matchId && payload.commentary) {
        setAiCommentary(payload.commentary);
      }
    };

    const handleJoined = (payload: { matchId: string }) => {
      if (payload.matchId === matchId) {
        void fetchLatestScore();
      }
    };

    const unsubscribeRoom = subscribeToMatchRoom(matchId);

    socket.on("match:scoreUpdate", handleScoreUpdate);
    socket.on("match:statusUpdate", handleStatusUpdate);
    socket.on("match:joined", handleJoined);
    socket.on("match:commentaryUpdate", handleCommentaryUpdate);

    void fetchLatestScore();

    const intervalId = window.setInterval(() => {
      void fetchLatestScore();
    }, 3000);

    return () => {
      isActive = false;

      window.clearInterval(intervalId);

      socket.off("match:scoreUpdate", handleScoreUpdate);
      socket.off("match:statusUpdate", handleStatusUpdate);
      socket.off("match:joined", handleJoined);
      socket.off("match:commentaryUpdate", handleCommentaryUpdate);

      unsubscribeRoom();
    };
  }, [matchId]);

  // Synchronize status from parent props
  useEffect(() => {
    setScore((previous) =>
      previous.status === initialScore.status
        ? previous
        : { ...previous, status: initialScore.status },
    );
  }, [initialScore.status]);

  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-lg">
      {/* Match Header */}
      <div className="flex items-center justify-between bg-linear-to-r from-emerald-700 to-green-600 px-6 py-5 text-white">
        <div>
          <p className="text-sm font-medium text-green-100">
            {score.title}
          </p>

          <h2 className="mt-1 text-xl font-bold">
            {score.teamA} vs {score.teamB}
          </h2>
        </div>

        <span className="flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-sm font-semibold">
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-400" />
          {score.status.toUpperCase()}
        </span>
      </div>

      {/* Current Score */}
      <div className="p-6">
        <div className="flex flex-col items-center justify-center">
          <p className="text-sm font-medium uppercase tracking-widest text-gray-500">
            Current Score
          </p>

          <div className="mt-2 text-5xl font-extrabold tracking-tight text-gray-900">
            {score.runs}
            <span className="text-gray-400">/</span>
            {score.wickets}
          </div>

          <p className="mt-2 text-lg font-medium text-gray-600">
            Overs {formatOvers(score.legalBalls)}
          </p>
        </div>

        {/* Match Statistics */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-gray-50 p-4 text-center">
            <p className="text-xs font-medium uppercase text-gray-500">
              Innings
            </p>

            <p className="mt-1 text-xl font-bold text-gray-900">
              {score.currentInnings}
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-4 text-center">
            <p className="text-xs font-medium uppercase text-gray-500">
              Legal Balls
            </p>

            <p className="mt-1 text-xl font-bold text-gray-900">
              {score.legalBalls}
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-4 text-center">
            <p className="text-xs font-medium uppercase text-gray-500">
              Deliveries
            </p>

            <p className="mt-1 text-xl font-bold text-gray-900">
              {score.totalDeliveries}
            </p>
          </div>
        </div>
      </div>

      {/* Live Ball Feed */}
      <div className="border-t border-gray-100 px-6 py-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-500">
            Ball Feed
          </p>

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              wsStatus === "connected"
                ? "bg-green-100 text-green-700"
                : wsStatus === "connecting"
                  ? "bg-yellow-100 text-yellow-700"
                  : "bg-red-100 text-red-700"
            }`}
          >
            {wsStatus.toUpperCase()}
          </span>
        </div>

        <p className="mt-2 text-sm text-gray-700">
          {lastBall}
        </p>
      </div>

      {/* AI Commentary */}
      <div className="border-t border-violet-100 bg-gradient-to-r from-violet-50 to-indigo-50 px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-xl">
            🤖
          </div>

          <div>
            <h3 className="text-sm font-bold text-violet-900">
              AI Match Commentary
            </h3>

            <p className="text-xs text-violet-600">
              Powered by Groq AI • Live updates
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-violet-100 bg-white/80 p-4">
          <p className="text-sm leading-relaxed text-gray-800">
            {aiCommentary}
          </p>
        </div>
      </div>
    </section>
  );
};

export default LiveScoreboard;
