import { useEffect, useState } from "react";
import MatchList from "../components/MatchList";
import { getAllMatches } from "../services/matchService";
import type { Match } from "../services/matchService";
import { Link } from "react-router-dom";
import { logoutUser } from "../services/authService";
import Navbar from "../components/Navbar";

const Home = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentUser, setCurrentUser] = useState(() => {
    const storedUser = localStorage.getItem("user");

    return storedUser
      ? (JSON.parse(storedUser) as {
          username: string;
          role: "user" | "admin";
        })
      : null;
  });

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getAllMatches();

        setMatches(data);
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Something went wrong",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();
  }, []);

  const liveMatches = matches.filter((match) => match.status === "live");

  const upcomingMatches = matches.filter(
    (match) => match.status === "upcoming",
  );

  const completedMatches = matches.filter(
    (match) => match.status === "completed",
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Navbar */}
      <Navbar />

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-emerald-950 via-emerald-800 to-green-700 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-bold tracking-wider text-emerald-100">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-400" />
              REAL-TIME CRICKET
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Every Match.
              <br />
              Every Moment.
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-6 text-emerald-100 sm:text-base">
              Follow live scores, match updates, and ball-by-ball commentary
              with KrikBuzz Live.
            </p>
          </div>
        </div>
      </section>

      {/* Match Dashboard */}
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {loading ? (
          <div className="py-20 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />

            <p className="mt-4 font-semibold text-slate-600">
              Loading matches...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <h2 className="font-bold text-red-700">Unable to load matches</h2>

            <p className="mt-2 text-sm text-red-600">{error}</p>

            <p className="mt-2 text-sm text-slate-500">
              Make sure your backend is running.
            </p>
          </div>
        ) : (
          <>
            <MatchList
              title="Live Matches"
              matches={liveMatches}
              id="live-matches"
            />

            <MatchList
              title="Upcoming Matches"
              matches={upcomingMatches}
              id="upcoming-matches"
            />

            <MatchList title="Completed Matches" matches={completedMatches} />
          </>
        )}
      </main>
    </div>
  );
};

export default Home;
