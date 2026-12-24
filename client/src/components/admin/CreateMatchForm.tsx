
import { useState } from "react";
import { createMatch } from "../../services/adminService";

interface CreateMatchFormProps {
  onMatchCreated: () => void;
}

const CreateMatchForm = ({ onMatchCreated }: CreateMatchFormProps) => {
  const [title, setTitle] = useState("");
  const [teamA, setTeamA] = useState("");
  const [teamB, setTeamB] = useState("");
  const [totalDeliveries, setTotalDeliveries] = useState(120);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (teamA.trim() === teamB.trim()) {
      alert("Both teams must be different.");
      return;
    }

    try {
      setLoading(true);

      await createMatch({
        title,
        teamA,
        teamB,
        totalDeliveries,
      });

      alert("Match created successfully!");

      setTitle("");
      setTeamA("");
      setTeamB("");
      setTotalDeliveries(120);

      onMatchCreated();
    } catch (error) {
  console.error("Create match error:", error);

  if (error instanceof Error) {
    alert(error.message);
  } else {
    alert("An unexpected error occurred.");
  }
}  finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl bg-white rounded-xl shadow-sm p-8">
      <h2 className="text-2xl font-bold text-slate-900 mb-6">
        Create New Match
      </h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label className="block text-sm font-medium mb-2">
            Match Title
          </label>

          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. India vs Australia - T20"
            required
            className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Team A
          </label>

          <input
            type="text"
            value={teamA}
            onChange={(event) => setTeamA(event.target.value)}
            placeholder="Enter Team A"
            required
            className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Team B
          </label>

          <input
            type="text"
            value={teamB}
            onChange={(event) => setTeamB(event.target.value)}
            placeholder="Enter Team B"
            required
            className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Total Deliveries
          </label>

          <select
            value={totalDeliveries}
            onChange={(event) =>
              setTotalDeliveries(Number(event.target.value))
            }
            className="w-full border border-slate-300 rounded-lg px-4 py-3"
          >
            <option value={120}>120 deliveries (T20)</option>
            <option value={300}>300 deliveries (50 overs)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-green-600 text-white font-semibold py-3 rounded-lg hover:bg-green-700 disabled:opacity-50"
        >
          {loading ? "Creating Match..." : "Create Match"}
        </button>
      </form>
    </div>
  );
};

export default CreateMatchForm;
