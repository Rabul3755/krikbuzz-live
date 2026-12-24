
import LiveScoreboard from "./components/LiveScoreboard";
import LiveBallHistory from "./components/LiveBallHistory";
import { useEffect, useRef, useState } from "react";
import { socket } from "./socket";

interface InitialScore {
  matchId: string;
  title: string;
  teamA: string;
  teamB: string;
  status: "upcoming" | "live" | "completed";
  currentInnings: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  totalDeliveries: number;
}

interface MatchSummary {
  _id: string;
  title: string;
  teamA: string;
  teamB: string;
  status: "upcoming" | "live" | "completed";
  currentInnings: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  totalDeliveries: number;
}

const App = () => {
  const [matchId, setMatchId] = useState("");
  const [initialScore, setInitialScore] = useState<InitialScore>();
  const [loadError, setLoadError] = useState("");
  const selectedMatchIdRef = useRef("");

  useEffect(() => {
    socket.connect();
    const handleStatusUpdate = (statusUpdate: {
      matchId: string;
      status: InitialScore["status"];
    }) => {
      if (statusUpdate.matchId !== selectedMatchIdRef.current) return;
      setInitialScore((previous) =>
        previous ? { ...previous, status: statusUpdate.status } : previous
      );
    };
    socket.on("match:statusUpdate", handleStatusUpdate);

    return () => {
      socket.off("match:statusUpdate", handleStatusUpdate);
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const serverUrl =
      import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

    const loadMatch = async () => {
      try {
        const matchesResponse = await fetch(`${serverUrl}/api/matches`, {
          signal: controller.signal,
        });
        if (!matchesResponse.ok) {
          throw new Error("Failed to fetch matches");
        }

        const matchesData = await matchesResponse.json() as {
          success: boolean;
          matches: MatchSummary[];
        };
        const match =
          matchesData.matches.find((item) => item.status === "live") ??
          matchesData.matches[0];

        if (!match) {
          throw new Error("No matches found");
        }

        selectedMatchIdRef.current = match._id;
        setMatchId(match._id);
        setInitialScore({
          matchId: match._id,
          title: match.title,
          teamA: match.teamA,
          teamB: match.teamB,
          status: match.status,
          currentInnings: match.currentInnings,
          runs: match.runs,
          wickets: match.wickets,
          legalBalls: match.legalBalls,
          totalDeliveries: match.totalDeliveries,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setLoadError(
          error instanceof Error ? error.message : "Failed to load match"
        );
      }
    };

    void loadMatch();
    return () => controller.abort();
  }, []);

  return (
    <div className="min-h-screen bg-slate-100">
      <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <h1 className="text-2xl font-extrabold text-emerald-700">
            KrikBuzz<span className="text-gray-900">Live</span>
          </h1>

          <span className="rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-700">
            Cricket Center
          </span>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">
            Live Match Center
          </h2>
          <p className="mt-2 text-gray-500">
            Follow every delivery in real time.
          </p>
        </div>

        {loadError && (
          <p className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">
            {loadError}
          </p>
        )}

        {!matchId && !loadError && (
          <p className="text-gray-500">Loading live match...</p>
        )}

        {matchId && initialScore && (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <LiveScoreboard
                  matchId={matchId}
                  initialScore={initialScore}
                />
              </div>

              <div className="lg:col-span-1">
                <div className="rounded-2xl bg-white p-6 shadow-lg">
                  <h3 className="text-lg font-bold text-gray-900">
                    Match Information
                  </h3>

                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Format</span>
                      <span className="font-semibold">T20</span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-gray-500">Teams</span>
                      <span className="font-semibold">
                        {initialScore.teamA} vs {initialScore.teamB}
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-gray-500">Status</span>
                      <span className="font-semibold text-emerald-600">
                        {initialScore.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <LiveBallHistory matchId={matchId} />
          </>
        )}
      </main>
    </div>
  );
};

export default App;
