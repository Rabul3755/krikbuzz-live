
const API_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";



const getAuthHeaders = () => {
  const token = localStorage.getItem("token");

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

// Fetch all matches
export const getAllMatches = async () => {
  const response = await fetch(`${API_URL}/api/matches`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch matches");
  }

  return response.json();
};

// Create a new match


 // Create a new match
export const createMatch = async (matchData: {
  title: string;
  teamA: string;
  teamB: string;
  totalDeliveries: number;
}) => {
  const response = await fetch(`${API_URL}/api/admin/matches`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(matchData),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to create match");
  }

  return result;
};

// Start a match
export const startMatch = async (matchId: string) => {
  const response = await fetch(
    `${API_URL}/api/admin/matches/${matchId}/start`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to start match");
  }

  return result;
};

// Complete a match
export const completeMatch = async (matchId: string) => {
  const response = await fetch(
    `${API_URL}/api/admin/matches/${matchId}/complete`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to complete match");
  }

  return result;
};

