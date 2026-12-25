
const API_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

export interface DeliveryPayload {
  batter: string;
  bowler: string;
  batterRuns: number;
  extraRuns: number;
  extraType: "none" | "wide" | "no-ball" | "bye" | "leg-bye";
  isWicket: boolean;
  wicketType?: string;
}

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

export const getScoreboard = async (matchId: string) => {
  const response = await fetch(
    `${API_URL}/api/matches/${matchId}/scoreboard`,
    { headers: getHeaders() }
  );

  if (!response.ok) throw new Error("Failed to fetch scoreboard");
  return response.json();
};

export const getBallHistory = async (matchId: string) => {
  const response = await fetch(
    `${API_URL}/api/matches/${matchId}/balls`,
    { headers: getHeaders() }
  );

  if (!response.ok) throw new Error("Failed to fetch ball history");
  return response.json();
};

export const recordDelivery = async (
  matchId: string,
  payload: DeliveryPayload
) => {
  const response = await fetch(
    `${API_URL}/api/admin/matches/${matchId}/balls`,
    {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(payload),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to record delivery");
  }

  return data;
};

export const undoLastDelivery = async (matchId: string) => {
  const response = await fetch(
    `${API_URL}/api/admin/matches/${matchId}/balls/last`,
    {
      method: "DELETE",
      headers: getHeaders(),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to undo delivery");
  }

  return data;
};
