export interface Match {
  _id: string;
  title: string;
  teamA: string;
  teamB: string;
  status: "upcoming" | "live" | "completed";
  currentInnings: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  totalDeliveries: number;
}

const API_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

export const getAllMatches = async (): Promise<Match[]> => {
  const response = await fetch(`${API_URL}/api/matches`);

  if (!response.ok) {
    throw new Error("Failed to fetch matches");
  }

  const data = await response.json();

  return data.matches;
};

export const getMatchById = async (
  matchId: string
): Promise<Match> => {
  const response = await fetch(`${API_URL}/api/matches/${matchId}`);

  if (!response.ok) {
    throw new Error("Failed to fetch match details");
  }

  const data = await response.json();

  return data.match;
};