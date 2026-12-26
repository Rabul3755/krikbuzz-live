
const API_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

export interface ChatMessage {
  _id: string;
  matchId: string;
  userId: string;
  username: string;
  message: string;
  createdAt: string;
}

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Please log in to send chat messages.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

export const getChatMessages = async (
  matchId: string
): Promise<ChatMessage[]> => {
  const response = await fetch(
    `${API_URL}/api/matches/${matchId}/chat`
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to load chat messages");
  }

  return result.messages;
};

export const sendChatMessage = async (
  matchId: string,
  message: string
): Promise<ChatMessage> => {
  const response = await fetch(
    `${API_URL}/api/matches/${matchId}/chat`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ message }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to send chat message");
  }

  return result.chatMessage;
};
