
import { useEffect, useState } from "react";
import { socket, subscribeToMatchRoom } from "../socket";
import type { BallUpdate } from "../socket-events";

interface Ball extends BallUpdate {}

interface Props {
  matchId: string;
}

const DEFAULT_VISIBLE_BALLS = 8;

const mergeBalls = (balls: Ball[], additions: Ball[]): Ball[] => {
  const byId = new Map<string, Ball>();

  for (const ball of [...balls, ...additions]) {
    byId.set(ball._id, ball);
  }

  return [...byId.values()].sort((a, b) => b.sequence - a.sequence);
};

const LiveBallHistory = ({ matchId }: Props) => {
  const [balls, setBalls] = useState<Ball[]>([]);
  const [showFullHistory, setShowFullHistory] = useState(false);

  useEffect(() => {
    const serverUrl =
      import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

    const synchronizeHistory = async () => {
      try {
        const response = await fetch(
          `${serverUrl}/api/matches/${matchId}/balls`
        );

        if (!response.ok) return;

        const data = (await response.json()) as {
          success: boolean;
          balls: Ball[];
        };

        setBalls((previous) => mergeBalls(previous, data.balls));
      } catch {
        // Preserve existing history if the API is temporarily unavailable.
      }
    };

    const handleBallUpdate = (newBall: Ball) => {
      if (newBall.matchId !== matchId) return;

      setBalls((previousBalls) => mergeBalls(previousBalls, [newBall]));
    };

    const handleJoined = (payload: { matchId: string }) => {
      if (payload.matchId === matchId) {
        void synchronizeHistory();
      }
    };

    void synchronizeHistory();

    const unsubscribeRoom = subscribeToMatchRoom(matchId);

    socket.on("match:ballUpdate", handleBallUpdate);
    socket.on("match:joined", handleJoined);

    return () => {
      socket.off("match:ballUpdate", handleBallUpdate);
      socket.off("match:joined", handleJoined);
      unsubscribeRoom();
    };
  }, [matchId]);

  const visibleBalls = showFullHistory
    ? balls
    : balls.slice(0, DEFAULT_VISIBLE_BALLS);

  return (
    <section className="mt-6 overflow-hidden rounded-2xl bg-white shadow-lg">
      {/* Header */}
      <div className="border-b border-gray-100 px-5 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
              Ball-by-Ball Commentary
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Latest delivery updates
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            LIVE
          </span>
        </div>
      </div>

      {/* History */}
      <div className="p-4 sm:p-5">
        {balls.length === 0 ? (
          <div className="rounded-xl bg-gray-50 py-10 text-center">
            <div className="text-3xl">🏏</div>

            <p className="mt-3 font-semibold text-gray-700">
              Waiting for deliveries
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Ball updates will appear here automatically.
            </p>
          </div>
        ) : (
          <>
            <div
              className={`space-y-3 ${
                showFullHistory
                  ? "max-h-[420px] overflow-y-auto pr-1"
                  : ""
              }`}
            >
              {visibleBalls.map((ball) => {
                const totalRuns = ball.batterRuns + ball.extraRuns;

                return (
                  <div
                    key={ball._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 transition hover:bg-gray-50 sm:p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800 sm:h-12 sm:w-12">
                        {ball.overNumber}.{ball.ballNumber}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-900 sm:text-base">
                          {ball.batter}
                        </p>

                        <p className="truncate text-xs text-gray-500 sm:text-sm">
                          Bowler: {ball.bowler}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`shrink-0 rounded-lg px-3 py-2 text-xs font-bold sm:px-4 sm:text-sm ${
                        ball.isWicket
                          ? "bg-red-100 text-red-700"
                          : totalRuns >= 4
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {ball.isWicket
                        ? "WICKET"
                        : `${totalRuns} RUN${totalRuns === 1 ? "" : "S"}`}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* History toggle */}
            {balls.length > DEFAULT_VISIBLE_BALLS && (
              <div className="mt-4 border-t border-gray-100 pt-4 text-center">
                <button
                  type="button"
                  onClick={() => setShowFullHistory((previous) => !previous)}
                  aria-expanded={showFullHistory}
                  className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                >
                  {showFullHistory
                    ? "Show latest 8 deliveries"
                    : `View full ball history (${balls.length})`}

                  <span aria-hidden="true">
                    {showFullHistory ? "↑" : "↓"}
                  </span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default LiveBallHistory;
