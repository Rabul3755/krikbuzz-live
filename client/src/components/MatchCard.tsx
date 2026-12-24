import { Link } from "react-router-dom";
import type { Match } from "../services/matchService";

interface Props {
  match: Match;
}

const formatOvers = (legalBalls: number) => {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
};

const MatchCard = ({ match }: Props) => {
  const isLive = match.status === "live";
  const isCompleted = match.status === "completed";

  return (
    <Link
      to={`/matches/${match._id}`}
      className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <p className="truncate text-sm font-semibold text-slate-600">
          {match.title}
        </p>

        {isLive ? (
          <span className="flex shrink-0 items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
            LIVE
          </span>
        ) : isCompleted ? (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
            COMPLETED
          </span>
        ) : (
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
            UPCOMING
          </span>
        )}
      </div>

      {/* Teams and Score */}
      <div className="space-y-5 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-sm font-extrabold text-blue-700">
              {match.teamA.slice(0, 2).toUpperCase()}
            </div>

            <span className="font-bold text-slate-900">
              {match.teamA}
            </span>
          </div>

          {isLive || isCompleted ? (
            <div className="text-right">
              <p className="text-xl font-extrabold text-slate-900">
                {match.runs}/{match.wickets}
              </p>

              <p className="text-xs text-slate-500">
                {formatOvers(match.legalBalls)} Overs
              </p>
            </div>
          ) : (
            <span className="text-sm font-medium text-slate-400">
              VS
            </span>
          )}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-sm font-extrabold text-amber-700">
              {match.teamB.slice(0, 2).toUpperCase()}
            </div>

            <span className="font-bold text-slate-900">
              {match.teamB}
            </span>
          </div>

          <span className="text-sm text-slate-400">
            {isLive ? "In progress" : isCompleted ? "Finished" : "Not started"}
          </span>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
        <span className="text-xs font-medium text-slate-500">
          {match.status === "live"
            ? `Innings ${match.currentInnings}`
            : "Match Center"}
        </span>

        <span className="text-sm font-bold text-emerald-600 transition group-hover:translate-x-1">
          View Details →
        </span>
      </div>
    </Link>
  );
};

export default MatchCard;