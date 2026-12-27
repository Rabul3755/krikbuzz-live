
import { useState } from "react";

const API_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

interface PredictionPanelProps {
  matchId: string;
  status: "upcoming" | "live" | "completed";
}

const buckets = [
  { value: 0, label: "0–5 runs" },
  { value: 1, label: "6–10 runs" },
  { value: 2, label: "11–15 runs" },
  { value: 3, label: "16–20 runs" },
  { value: 4, label: "21+ runs" },
];

const PredictionPanel = ({
  matchId,
  status,
}: PredictionPanelProps) => {
  const [predictedBucket, setPredictedBucket] = useState("2");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<
    "success" | "error" | ""
  >("");

  const submitPrediction = async (
    event: React.FormEvent<HTMLFormElement>,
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

    const bucket = Number(predictedBucket);

    if (!Number.isInteger(bucket) || bucket < 0 || bucket > 4) {
      setMessage("Please select a valid runs bucket.");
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
            predictedBucket: bucket,
          }),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to submit prediction",
        );
      }

      setMessage(
        result.message || "Your prediction was submitted!",
      );
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while submitting your prediction.",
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
            Choose the runs bucket for the upcoming over.
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-center">
          <p className="text-xs font-medium text-emerald-700">
            Scoring
          </p>
          <p className="text-lg font-extrabold text-emerald-800">
            +10 exact
          </p>
          <p className="text-xs text-emerald-700">
            +3 adjacent
          </p>
        </div>
      </div>

      {status !== "live" ? (
        <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
          Predictions are available when the match is live.
        </div>
      ) : (
        <form onSubmit={submitPrediction} className="mt-5">
          <fieldset disabled={loading}>
            <legend className="mb-3 block text-sm font-semibold text-slate-700">
              Select a runs bucket
            </legend>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {buckets.map((bucket) => (
                <label
                  key={bucket.value}
                  className={`cursor-pointer rounded-xl border p-4 text-center font-semibold transition ${
                    predictedBucket === String(bucket.value)
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-200"
                      : "border-slate-300 bg-white text-slate-700 hover:border-emerald-400"
                  }`}
                >
                  <input
                    type="radio"
                    name="predictedBucket"
                    value={bucket.value}
                    checked={
                      predictedBucket === String(bucket.value)
                    }
                    onChange={(event) =>
                      setPredictedBucket(event.target.value)
                    }
                    className="sr-only"
                  />
                  {bucket.label}
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={loading}
            className="mt-4 w-full rounded-xl bg-emerald-600 px-6 py-3 font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Submitting..." : "Submit Prediction"}
          </button>

          {message && (
            <div
              role="status"
              aria-live="polite"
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
