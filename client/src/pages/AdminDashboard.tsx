
import { useCallback, useEffect, useState } from "react";

import AdminSidebar from "../components/admin/AdminSidebar";
import AdminStats from "../components/admin/AdminStats";
import MatchManagementTable from "../components/admin/MatchManagementTable";

import { getAllMatches } from "../services/adminService";

interface Match {
  _id: string;
  title: string;
  teamA: string;
  teamB: string;
  status: "upcoming" | "live" | "completed";
}

interface MatchesResponse {
  success: boolean;
  count: number;
  matches: Match[];
}

const AdminDashboard = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMatches = useCallback(async () => {
    try {
      setError("");

      const response: MatchesResponse = await getAllMatches();

      setMatches(response.matches);
    } catch (error) {
      console.error(error);
      setError("Failed to load matches. Please check your server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const totalMatches = matches.length;

  const liveMatches = matches.filter(
    (match) => match.status === "live"
  ).length;

  const upcomingMatches = matches.filter(
    (match) => match.status === "upcoming"
  ).length;

  const completedMatches = matches.filter(
    (match) => match.status === "completed"
  ).length;

  return (
    <div className="flex min-h-screen bg-slate-100">
      <AdminSidebar />

      <main className="flex-1 p-6 md:p-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Admin Dashboard
          </h1>

          <p className="text-slate-500 mt-2">
            Manage matches and monitor KrikBuzz Live.
          </p>
        </div>

        <AdminStats
          totalMatches={totalMatches}
          liveMatches={liveMatches}
          upcomingMatches={upcomingMatches}
          completedMatches={completedMatches}
        />

        <div className="mt-10">
          <h2 className="text-xl font-bold text-slate-900">
            Match Management
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Start upcoming matches or complete live matches.
          </p>
        </div>

        {loading ? (
          <p className="mt-6 text-slate-500">Loading matches...</p>
        ) : error ? (
          <p className="mt-6 text-red-600">{error}</p>
        ) : (
          <MatchManagementTable
            matches={matches}
            onMatchUpdated={loadMatches}
          />
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
