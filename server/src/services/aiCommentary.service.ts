
interface CommentaryInput {
  innings: number;
  overNumber: number;
  ballNumber: number;
  batter: string;
  bowler: string;
  batterRuns: number;
  extraRuns: number;
  extraType: string;
  totalRuns: number;
  isWicket: boolean;
  wicketType?: string;
  score: string;
  overs: string;
  teamA: string;
  teamB: string;
}

const GROQ_API_URL =
  "https://api.groq.com/openai/v1/chat/completions";

const GROQ_MODEL =
  process.env.GROQ_MODEL || "openai/gpt-oss-20b";

// Keep commentary requests under the model's RPM quota.
// This is per server process.
const AI_COMMENTARY_INTERVAL_MS = 8000;
let lastAICommentaryRequestAt = 0;

const createFallbackCommentary = (
  input: CommentaryInput
): string => {
  const delivery = `${input.overNumber}.${input.ballNumber}`;

  if (input.isWicket) {
    return `WICKET! ${input.bowler} dismisses ${input.batter} with a ${input.wicketType ?? "wicket"}. The score is ${input.score} after ${input.overs} overs.`;
  }

  if (input.extraType === "wide") {
    return `Wide from ${input.bowler}. An extra run for the batting side. Score: ${input.score}.`;
  }

  if (input.extraType === "no-ball") {
    return `No-ball from ${input.bowler}. ${input.totalRuns} run${input.totalRuns === 1 ? "" : "s"} added. Score: ${input.score}.`;
  }

  if (input.totalRuns === 6) {
    return `${input.batter} launches it for SIX! A big hit at ${delivery}. Score: ${input.score}.`;
  }

  if (input.totalRuns === 4) {
    return `FOUR! ${input.batter} finds the boundary at ${delivery}. Score: ${input.score}.`;
  }

  if (input.totalRuns > 0) {
    return `${input.batter} collects ${input.totalRuns} run${input.totalRuns === 1 ? "" : "s"} at ${delivery}. Score: ${input.score}.`;
  }

  return `Dot ball! ${input.bowler} keeps ${input.batter} quiet at ${delivery}. Score: ${input.score}.`;
};

export const generateBallCommentary = async (
  input: CommentaryInput
): Promise<string> => {
  const fallback = createFallbackCommentary(input);
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    console.warn("[AI Commentary] GROQ_API_KEY is not configured.");
    return fallback;
  }

  const now = Date.now();

  // Skip AI if the last request was too recent.
  // Fallback commentary is returned immediately.
  if (now - lastAICommentaryRequestAt < AI_COMMENTARY_INTERVAL_MS) {
    return fallback;
  }

  lastAICommentaryRequestAt = now;

  try {
    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.7,
        max_completion_tokens: 120,
        messages: [
          {
            role: "system",
            content: `
You are an enthusiastic professional cricket commentator for KrikBuzz Live.

Write one concise, natural ball-by-ball commentary sentence.
Use only the facts provided in the delivery data.
Do not invent field placements, shot types, player emotions, match events, or crowd reactions.
Mention the batter, bowler, or result naturally.
Keep the commentary under 35 words.
Do not output markdown, labels, or multiple alternatives.
            `.trim(),
          },
          {
            role: "user",
            content: JSON.stringify(input),
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();

      if (response.status === 429) {
        console.warn(
          "[AI Commentary] Groq rate limit reached. Using fallback commentary."
        );
      } else {
        console.error("[AI Commentary] Groq API error:", {
          status: response.status,
          response: errorText,
        });
      }

      return fallback;
    }

    const data = (await response.json()) as {
      choices?: {
        message?: {
          content?: string;
        };
      }[];
    };

    const commentary = data.choices?.[0]?.message?.content?.trim();

    if (!commentary) {
      return fallback;
    }

    return commentary.replace(/^["']|["']$/g, "");
  } catch (error) {
    console.error("[AI Commentary] Generation failed:", error);
    return fallback;
  }
};
