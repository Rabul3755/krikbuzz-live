
import { useEffect, useRef, useState, type FormEvent } from "react";

interface AskMatchProps {
  matchId: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const API_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

const SUGGESTIONS = [
  "What is the current score?",
  "How many runs are needed to win?",
  "What happened in the last over?",
];

const AskMatch = ({ matchId }: AskMatchProps) => {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || loading) return;

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Please log in to use Ask the Match.");
      return;
    }

    setMessages((previous) => [
      ...previous,
      { role: "user", content: trimmedQuestion },
    ]);

    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/matches/${matchId}/ask`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question: trimmedQuestion }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to get AI answer");
      }

      if (!data.answer || typeof data.answer !== "string") {
        throw new Error("AI returned an invalid response. Please try again.");
      }

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: data.answer },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="ask-match-heading"
      className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-4">
        <h2
          id="ask-match-heading"
          className="text-xl font-bold text-gray-900"
        >
          🤖 Ask the Match
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Ask AI about the match using available match data.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={loading}
            onClick={() => {
              setQuestion(suggestion);
              setError("");
            }}
            className="rounded-full border border-gray-200 px-3 py-2 text-xs text-gray-700 transition hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div
        role="log"
        aria-live="polite"
        aria-label="Ask the Match conversation"
        className="mb-4 max-h-96 space-y-3 overflow-y-auto rounded-xl bg-gray-50 p-3"
      >
        {messages.length === 0 && !loading && (
          <p className="py-5 text-center text-sm text-gray-500">
            Start by asking a question about this match.
          </p>
        )}

        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm ${
                message.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-800 shadow-sm"
              }`}
            >
              {message.content.replace(/\*\*/g, "")}
            </div>
          </div>
        ))}

        {loading && (
          <div
            className="flex justify-start"
            aria-label="AI is generating an answer"
          >
            <p className="rounded-2xl bg-white px-4 py-3 text-sm text-gray-500 shadow-sm">
              AI is analyzing the match...
            </p>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {error && (
        <p
          role="alert"
          className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600"
        >
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(event) => {
            setQuestion(event.target.value);
            setError("");
          }}
          placeholder="Ask a question about the match..."
          aria-label="Your match question"
          maxLength={500}
          disabled={loading}
          className="min-w-0 flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
        />

        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Asking..." : "Ask"}
        </button>
      </form>
    </section>
  );
};

export default AskMatch;
