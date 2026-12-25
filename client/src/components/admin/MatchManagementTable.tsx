
import { startMatch, completeMatch } from "../../services/adminService";
import { useNavigate } from "react-router-dom";
interface Match {
  _id: string;
  title: string;
  teamA: string;
  teamB: string;
  status: "upcoming" | "live" | "completed";
}

interface MatchManagementTableProps {
  matches: Match[];
  onMatchUpdated: () => void;
}

const MatchManagementTable = ({
  matches,
  onMatchUpdated,
}: MatchManagementTableProps) => {
  const navigate = useNavigate();
  const handleStartMatch = async (matchId: string) => {
    try {
      await startMatch(matchId);
      onMatchUpdated();
    } catch (error) {
      console.error(error);
      alert("Failed to start match");
    }
  };

  const handleCompleteMatch = async (matchId: string) => {
    try {
      await completeMatch(matchId);
      onMatchUpdated();
    } catch (error) {
      console.error(error);
      alert("Failed to complete match");
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-x-auto mt-8">
      <table className="w-full text-left">
        <thead className="bg-slate-100 text-slate-600">
          <tr>
            <th className="p-4">Match</th>
            <th className="p-4">Teams</th>
            <th className="p-4">Status</th>
            <th className="p-4">Actions</th>
          </tr>
        </thead>

        <tbody>
          {matches.length === 0 ? (
            <tr>
              <td colSpan={4} className="p-6 text-center text-slate-500">
                No matches found.
              </td>
            </tr>
          ) : (
            matches.map((match) => (
              <tr key={match._id} className="border-t border-slate-200">
                <td className="p-4 font-medium">{match.title}</td>

                <td className="p-4">
                  {match.teamA} vs {match.teamB}
                </td>

                <td className="p-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      match.status === "live"
                        ? "bg-red-100 text-red-600"
                        : match.status === "upcoming"
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {match.status.toUpperCase()}
                  </span>
                </td>

                <td className="p-4">
                  <div className="flex gap-2">
                    {match.status === "upcoming" && (
                      <button
                        onClick={() => handleStartMatch(match._id)}
                        className="bg-green-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-green-700"
                      >
                        Start
                      </button>
                    )}

                    {match.status === "live" && (
                      <>
                        <button
                          onClick={() => handleCompleteMatch(match._id)}
                          className="bg-red-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-red-700"
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => navigate(`/admin/scoring/${match._id}`)}
                          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                        >
                          Score
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default MatchManagementTable;
