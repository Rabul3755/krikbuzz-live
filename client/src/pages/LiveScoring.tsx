
import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { io } from "socket.io-client";

import {
  getScoreboard,
  getBallHistory,
  recordDelivery,
  undoLastDelivery,
  type DeliveryPayload,
} from "../services/scoringService";

const API_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

interface Score {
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

interface Ball {
  _id: string;
  innings: number;
  sequence: number;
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

const LiveScoring = () => {
  const { matchId } = useParams<{ matchId: string }>();

  const [score, setScore] = useState<Score | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [batter, setBatter] = useState("");
  const [bowler, setBowler] = useState("");
  const [batterRuns, setBatterRuns] = useState(0);
  const [extraType, setExtraType] =
    useState<DeliveryPayload["extraType"]>("none");
  const [extraRuns, setExtraRuns] = useState(0);
  const [isWicket, setIsWicket] = useState(false);
  const [wicketType, setWicketType] = useState("bowled");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const refreshData = useCallback(async () => {
    if (!matchId) return;

    try {
      const [scoreData, ballData] = await Promise.all([
        getScoreboard(matchId),
        getBallHistory(matchId),
      ]);

      setScore(scoreData.scoreboard ?? scoreData);
      setBalls(ballData.balls ?? ballData);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to load match"
      );
    }
  }, [matchId]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (!matchId) return;

    const socket = io(API_URL);
    socket.emit("match:join", matchId);

    socket.on("match:scoreUpdate", refreshData);
    socket.on("match:ballUpdate", refreshData);
    socket.on("match:ballRemoved", refreshData);

    return () => {
      socket.emit("match:leave", matchId);
      socket.disconnect();
    };
  }, [matchId, refreshData]);

  const handleRecordDelivery = async () => {
    if (!matchId) return;

    if (!batter.trim() || !bowler.trim()) {
      setMessage("Please enter batter and bowler names.");
      return;
    }

    if (extraType === "wide" || extraType === "no-ball") {
      if (extraRuns < 1) {
        setMessage("Wide and no-ball must have at least 1 extra run.");
        return;
      }
    }

    const payload: DeliveryPayload = {
      batter: batter.trim(),
      bowler: bowler.trim(),
      batterRuns:
        extraType === "bye" || extraType === "leg-bye" ? 0 : batterRuns,
      extraRuns,
      extraType,
      isWicket,
      ...(isWicket ? { wicketType } : {}),
    };

    try {
      setLoading(true);
      setMessage("");

      await recordDelivery(matchId, payload);
      await refreshData();

      setBatterRuns(0);
      setExtraType("none");
      setExtraRuns(0);
      setIsWicket(false);

      setMessage("Delivery recorded successfully!");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to record delivery"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUndo = async () => {
    if (!matchId) return;

    if (!window.confirm("Undo the last delivery?")) return;

    try {
      setLoading(true);
      setMessage("");

      await undoLastDelivery(matchId);
      await refreshData();

      setMessage("Last delivery undone.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to undo delivery"
      );
    } finally {
      setLoading(false);
    }
  };

  const formatOvers = (legalBalls: number) =>
    `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

  const currentInningsBalls = balls
    .filter((ball) => ball.innings === score?.currentInnings)
    .sort((a, b) => b.sequence - a.sequence);

  if (!score) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading scoring panel...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/admin"
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              ← Back to Admin Dashboard
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              Live Scoring
            </h1>
            <p className="text-slate-500">{score.title}</p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              score.status === "live"
                ? "bg-green-100 text-green-700"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {score.status.toUpperCase()}
          </span>
        </div>

        {/* Scoreboard */}
        <div className="rounded-2xl bg-slate-900 p-6 text-white shadow-lg">
          <p className="text-sm text-slate-400">
            {score.currentInnings === 1 ? score.teamA : score.teamB}
            {" — Innings "}
            {score.currentInnings}
          </p>

          <div className="mt-3 flex flex-wrap items-end gap-4">
            <h2 className="text-5xl font-extrabold">
              {score.runs}/{score.wickets}
            </h2>
            <p className="pb-1 text-lg text-slate-300">
              Overs {formatOvers(score.legalBalls)}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-700 pt-4">
            <div>
              <p className="text-xs text-slate-400">Total Deliveries</p>
              <p className="text-xl font-semibold">{score.totalDeliveries}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Current Innings</p>
              <p className="text-xl font-semibold">{score.currentInnings}</p>
            </div>
          </div>
        </div>

        {message && (
          <div className="rounded-lg bg-white p-3 text-sm text-slate-700 shadow-sm">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Scoring controls */}
          <div className="space-y-5 rounded-2xl bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="text-xl font-bold text-slate-900">
              Record Delivery
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Batter
                </label>
                <input
                  value={batter}
                  onChange={(e) => setBatter(e.target.value)}
                  placeholder="Batter name"
                  className="w-full rounded-lg border p-3 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Bowler
                </label>
                <input
                  value={bowler}
                  onChange={(e) => setBowler(e.target.value)}
                  placeholder="Bowler name"
                  className="w-full rounded-lg border p-3 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-3 block text-sm font-medium">
                Batter Runs
              </label>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {[0, 1, 2, 3, 4, 6].map((run) => (
                  <button
                    key={run}
                    type="button"
                    onClick={() => setBatterRuns(run)}
                    className={`rounded-xl border py-4 text-xl font-bold transition ${
                      batterRuns === run
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    {run}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Extra Type
                </label>
                <select
                  value={extraType}
                  onChange={(e) => {
                    const value =
                      e.target.value as DeliveryPayload["extraType"];
                    setExtraType(value);

                    if (value === "bye" || value === "leg-bye") {
                      setBatterRuns(0);
                    }

                    if (value === "none") setExtraRuns(0);
                    else if (value === "wide" || value === "no-ball") {
                      setExtraRuns(1);
                    }
                  }}
                  className="w-full rounded-lg border p-3"
                >
                  <option value="none">No Extra</option>
                  <option value="wide">Wide</option>
                  <option value="no-ball">No-ball</option>
                  <option value="bye">Bye</option>
                  <option value="leg-bye">Leg-bye</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Extra Runs
                </label>
                <input
                  type="number"
                  min={0}
                  value={extraRuns}
                  disabled={extraType === "none"}
                  onChange={(e) => setExtraRuns(Number(e.target.value))}
                  className="w-full rounded-lg border p-3 disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="rounded-xl border border-red-100 bg-red-50 p-4">
              <label className="flex cursor-pointer items-center gap-3 font-semibold text-red-700">
                <input
                  type="checkbox"
                  checked={isWicket}
                  onChange={(e) => setIsWicket(e.target.checked)}
                  className="h-4 w-4"
                />
                Wicket
              </label>

              {isWicket && (
                <select
                  value={wicketType}
                  onChange={(e) => setWicketType(e.target.value)}
                  className="mt-3 w-full rounded-lg border p-3"
                >
                  <option value="bowled">Bowled</option>
                  <option value="caught">Caught</option>
                  <option value="lbw">LBW</option>
                  <option value="run-out">Run Out</option>
                  <option value="stumped">Stumped</option>
                  <option value="hit-wicket">Hit Wicket</option>
                  <option value="other">Other</option>
                </select>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={loading || score.status !== "live"}
                onClick={handleRecordDelivery}
                className="flex-1 rounded-xl bg-green-600 px-6 py-4 font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Processing..." : "Record Ball"}
              </button>

              <button
                type="button"
                disabled={loading || balls.length === 0}
                onClick={handleUndo}
                className="rounded-xl bg-red-600 px-6 py-4 font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                Undo Last Ball
              </button>
            </div>
          </div>

          {/* Ball history */}
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">
              Ball-by-Ball History
            </h2>

            <p className="mb-4 mt-1 text-sm text-slate-500">
              Innings {score.currentInnings}
            </p>

            <div className="max-h-[600px] space-y-3 overflow-y-auto">
              {currentInningsBalls.length === 0 ? (
                <p className="py-8 text-center text-slate-400">
                  No deliveries recorded yet.
                </p>
              ) : (
                currentInningsBalls.map((ball) => (
                  <div
                    key={ball._id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {ball.overNumber}.{ball.ballNumber} — {ball.batter}
                      </p>
                      <p className="text-xs text-slate-500">
                        Bowler: {ball.bowler}
                        {ball.extraType !== "none"
                          ? ` • ${ball.extraType}`
                          : ""}
                        {ball.isWicket
                          ? ` • Wicket (${ball.wicketType})`
                          : ""}
                      </p>
                    </div>

                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full font-bold ${
                        ball.isWicket
                          ? "bg-red-100 text-red-700"
                          : ball.totalRuns === 4 || ball.totalRuns === 6
                          ? "bg-blue-100 text-blue-700"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      {ball.isWicket ? "W" : ball.totalRuns}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveScoring;
