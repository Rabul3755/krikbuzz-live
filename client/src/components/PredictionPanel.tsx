
import { useState } from "react";

const API_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

interface PredictionPanelProps {
  matchId: string;
  status: "upcoming" | "live" | "completed";
}

const PredictionPanel = ({ matchId, status }: PredictionPanelProps) => {
  const [predictedRuns, setPredictedRuns] = useState("18");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");

  const submitPrediction = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setMessage("");
    setMessageType("");

    const token = localStorage.getItem("token");

    if (!token) {
      setMessage("Please log in to submit a prediction.");
      setMessageType("error");
      return;
    }

    const runs = Number(predictedRuns);

    if (!Number.isInteger(runs) || runs < 0 || runs > 60) {
      setMessage("Enter a valid prediction between 0 and 60 runs.");
      setMessageType("error");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/matches/${matchId}/predictions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            predictedRuns: runs,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to submit prediction");
      }

      setMessage(
        result.message || `Your prediction of ${runs} runs was submitted!`
      );
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while submitting your prediction."
      );
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-600">
            Fan Challenge
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Predict the next over
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Guess how many runs will be scored in the next over.
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-center">
          <p className="text-xs font-medium text-emerald-700">Points</p>
          <p className="text-lg font-extrabold text-emerald-800">
            +10 exact
          </p>
        </div>
      </div>

      {status !== "live" ? (
        <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
          Predictions are available when the match is live.
        </div>
      ) : (
        <form onSubmit={submitPrediction} className="mt-5">
          <label
            htmlFor="predictedRuns"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Predicted runs (0–60)
          </label>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="predictedRuns"
              type="number"
              min="0"
              max="60"
              step="1"
              required
              value={predictedRuns}
              onChange={(event) => setPredictedRuns(event.target.value)}
              disabled={loading}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-lg font-bold text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:flex-1"
              placeholder="Enter runs"
            />

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-emerald-600 px-6 py-3 font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Submitting..." : "Submit Prediction"}
            </button>
          </div>

          {message && (
            <div
              role="status"
              className={`mt-4 rounded-lg p-3 text-sm font-medium ${
                messageType === "success"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {message}
            </div>
          )}
        </form>
      )}
    </section>
  );
};

export default PredictionPanel;
