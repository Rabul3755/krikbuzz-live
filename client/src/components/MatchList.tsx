import MatchCard from "./MatchCard";
import type { Match } from "../services/matchService";

interface Props {
  title: string;
  matches: Match[];
  id?: string;
}

const MatchList = ({ title, matches, id }: Props) => {
  return (
    <section id={id} className="mb-10">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
          {title}
        </h2>

        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-bold text-slate-600">
          {matches.length}
        </span>
      </div>

      {matches.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="font-semibold text-slate-700">
            No matches available
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Matches will appear here when available.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {matches.map((match) => (
            <MatchCard key={match._id} match={match} />
          ))}
        </div>
      )}
    </section>
  );
};

export default MatchList;