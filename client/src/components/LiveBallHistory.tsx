
import { useEffect, useState } from "react";
import { socket, subscribeToMatchRoom } from "../socket";
import type { BallUpdate } from "../socket-events";

interface Ball extends BallUpdate {}

interface Props {
  matchId: string;
}

const LiveBallHistory = ({ matchId }: Props) => {
  const [balls, setBalls] = useState<Ball[]>([]);

  useEffect(() => {
    const handleBallUpdate = (newBall: Ball) => {
      if (newBall.matchId !== matchId) return;

      setBalls((previousBalls) => {
        if (previousBalls.some((ball) => ball._id === newBall._id)) {
          return previousBalls;
        }

        return [newBall, ...previousBalls];
      });
    };

    const unsubscribeRoom = subscribeToMatchRoom(matchId);
    socket.on("match:ballUpdate", handleBallUpdate);

    return () => {
      socket.off("match:ballUpdate", handleBallUpdate);
      unsubscribeRoom();
    };
  }, [matchId]);

  return (
    <section className="mt-6 overflow-hidden rounded-2xl bg-white shadow-lg">
      {/* Header */}
      <div className="border-b border-gray-100 px-6 py-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Ball-by-Ball Commentary
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Live delivery updates
            </p>
          </div>

          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            LIVE
          </span>
        </div>
      </div>

      {/* History */}
      <div className="p-6">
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
          <div className="space-y-4">
            {balls.map((ball) => (
              <div
                key={ball._id}
                className="flex items-center justify-between rounded-xl border border-gray-100 p-4 transition hover:bg-gray-50"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800">
                    {ball.overNumber}.{ball.ballNumber}
                  </div>

                  <div>
                    <p className="font-semibold text-gray-900">
                      {ball.batter}
                    </p>
                    <p className="text-sm text-gray-500">
                      Bowler: {ball.bowler}
                    </p>
                  </div>
                </div>

                <div
                  className={`rounded-lg px-4 py-2 text-sm font-bold ${
                    ball.isWicket
                      ? "bg-red-100 text-red-700"
                        : ball.batterRuns >= 4
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                    {ball.isWicket
                    ? "WICKET"
                      : `${ball.batterRuns + ball.extraRuns} RUN${
                          ball.batterRuns + ball.extraRuns === 1 ? "" : "S"
                      }`}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default LiveBallHistory;
