
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import LiveScoreboard from "../components/LiveScoreboard";
import LiveBallHistory from "../components/LiveBallHistory";
import PredictionPanel from "../components/PredictionPanel";
import Leaderboard from "../components/Leaderboard";
import AskMatch from "../components/AskMatch";
import FanChat from "../components/FanChat";

import { getMatchById } from "../services/matchService";
import type { Match } from "../services/matchService";

const MatchDetails = () => {
  const { matchId } = useParams<{ matchId: string }>();

  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!matchId) {
      setError("Invalid match ID");
      setLoading(false);
      return;
    }

    const fetchMatch = async () => {
      try {
        const data = await getMatchById(matchId);
        setMatch(data);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Failed to fetch match"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMatch();
  }, [matchId]);

  if (loading) {
    return (
      <div className="py-12 text-center font-semibold text-slate-600">
        Loading match details...
      </div>
    );
  }

  if (error || !match || !matchId) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <h2 className="text-2xl font-bold text-slate-900">
          Match not found
        </h2>

        <p className="mt-2 text-slate-500">
          {error || "Unable to find this match."}
        </p>

        <Link
          to="/"
          className="mt-6 inline-block rounded-lg bg-emerald-600 px-5 py-3 font-bold text-white hover:bg-emerald-700"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-8 pt-3 sm:px-6 sm:pt-4 lg:px-8">
      {/* Back navigation */}
      <div className="mb-4 min-h-8">
        <Link
          to="/"
          className="inline-flex items-center font-semibold text-emerald-700 transition-colors hover:text-emerald-900"
        >
          <span className="mr-2" aria-hidden="true">
            ←
          </span>
          Back to Matches
        </Link>
      </div>

      {/* Match scoreboard and information */}
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          {/* Reserve scoreboard space to reduce layout shifts */}
          <div className="min-h-[220px] sm:min-h-[240px]">
            <LiveScoreboard
              matchId={matchId}
              initialScore={{ ...match, matchId }}
            />
          </div>

          <div className="mt-6 min-w-0">
            <PredictionPanel
              matchId={matchId}
              status={match.status}
            />
          </div>
        </div>

        {/* Match information */}
        <aside className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Match Information
          </h2>

          <div className="mt-5 space-y-4 text-sm">
            <div className="flex justify-between gap-4">
              <span className="shrink-0 text-slate-500">
                Match
              </span>

              <span className="min-w-0 text-right font-semibold text-slate-900">
                {match.title}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="shrink-0 text-slate-500">
                Teams
              </span>

              <span className="min-w-0 text-right font-semibold text-slate-900">
                {match.teamA} vs {match.teamB}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="shrink-0 text-slate-500">
                Status
              </span>

              <span className="font-semibold capitalize text-emerald-700">
                {match.status}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Other match sections */}
      <section className="mt-6 min-w-0">
        <LiveBallHistory matchId={matchId} />
      </section>

      <section className="mt-6 min-w-0">
        <Leaderboard />
      </section>

      <section className="mt-6 min-w-0">
        <AskMatch matchId={matchId} />
      </section>

      <section className="mt-6 min-w-0">
        <FanChat matchId={matchId} />
      </section>
    </main>
  );
};

export default MatchDetails;