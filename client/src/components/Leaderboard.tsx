
import { useEffect, useState } from "react";

const API_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

interface LeaderboardUser {
  _id?: string;
  id?: string;
  username: string;
  points: number;
}

const Leaderboard = () => {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

const fetchLeaderboard = async () => {
      try {
        const response = await fetch(`${API_URL}/api/leaderboard`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load leaderboard");
        }

        const leaderboard = data.leaderboard || data.users || [];

        setUsers(
          [...leaderboard].sort(
            (a: LeaderboardUser, b: LeaderboardUser) =>
              b.points - a.points
          )
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    };

 useEffect(() => {
  fetchLeaderboard();

  const interval = setInterval(() => {
    fetchLeaderboard();
  }, 5000);

  return () => clearInterval(interval);
}, [fetchLeaderboard]);

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">
          🏆 Leaderboard
        </h2>
        <span className="text-sm text-gray-500">Top Players</span>
      </div>

      {loading && (
        <p className="text-gray-500">Loading leaderboard...</p>
      )}

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      {!loading && !error && users.length === 0 && (
        <p className="text-gray-500">
          No players have earned points yet.
        </p>
      )}

      {!loading && !error && users.length > 0 && (
        <div className="space-y-3">
          {users.slice(0, 10).map((user, index) => (
            <div
              key={user._id || user.id || user.username}
              className="flex items-center justify-between rounded-lg bg-gray-50 p-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-7 text-center font-bold text-gray-500">
                  {index === 0
                    ? "🥇"
                    : index === 1
                    ? "🥈"
                    : index === 2
                    ? "🥉"
                    : `#${index + 1}`}
                </span>

                <span className="font-medium text-gray-800">
                  {user.username}
                </span>
              </div>

              <span className="font-bold text-indigo-600">
                {user.points} pts
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default Leaderboard;
