import { useEffect, useRef, useState } from "react";
import { socket, subscribeToMatchRoom } from "../socket";
import {
  getChatMessages,
  sendChatMessage,
  type ChatMessage,
} from "../services/chatService";
import { useNavigate } from "react-router-dom";

interface FanChatProps {
  matchId: string;
}

const FanChat = ({ matchId }: FanChatProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const addMessage = (newMessage: ChatMessage) => {
    setMessages((previous) => {
      if (previous.some((item) => item._id === newMessage._id)) {
        return previous;
      }

      return [...previous, newMessage];
    });
  };

  useEffect(() => {
    let active = true;

    const loadMessages = async () => {
      try {
        setLoading(true);
        setError("");

        const chatMessages = await getChatMessages(matchId);

        if (active) {
          setMessages(chatMessages);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load chat");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadMessages();

    const unsubscribe = subscribeToMatchRoom(matchId);

    const handleNewMessage = (newMessage: ChatMessage) => {
      if (newMessage.matchId === matchId) {
        addMessage(newMessage);
      }
    };

    socket.on("chat:newMessage", handleNewMessage);

    return () => {
      active = false;
      socket.off("chat:newMessage", handleNewMessage);
      unsubscribe();
    };
  }, [matchId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const handleSendMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || sending) {
      return;
    }

    try {
      setSending(true);
      setError("");

      const sentMessage = await sendChatMessage(matchId, trimmedMessage);

      addMessage(sentMessage);
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const currentUser = JSON.parse(localStorage.getItem("user") || "null") as {
    id?: string;
    username?: string;
  } | null;

  return (
    <section className="mt-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Fan Chat</h2>

        <span className="flex items-center gap-2 text-sm text-green-600">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          Live
        </span>
      </div>

      <div className="h-80 space-y-3 overflow-y-auto rounded-lg bg-gray-50 p-3">
        {loading ? (
          <p className="text-center text-gray-500">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="text-center text-gray-500">
            No messages yet. Start the conversation!
          </p>
        ) : (
          messages.map((chatMessage) => {
            const isCurrentUser = chatMessage.userId === currentUser?.id;

            return (
              <div
                key={chatMessage._id}
                className={`flex ${
                  isCurrentUser ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-3 py-2 ${
                    isCurrentUser
                      ? "bg-blue-600 text-white"
                      : "bg-white text-gray-900 shadow-sm"
                  }`}
                >
                  <p className="mb-1 text-xs font-semibold">
                    {chatMessage.username}
                  </p>

                  <p className="break-words text-sm">{chatMessage.message}</p>

                  <p className="mt-1 text-right text-[10px] opacity-70">
                    {new Date(chatMessage.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            );
          })
        )}

        <div ref={messagesEndRef} />
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <form onSubmit={handleSendMessage} className="mt-3 flex gap-2">
        <input
          type="text"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={
            currentUser ? "Type your message..." : "Please log in to chat"
          }
          maxLength={500}
          disabled={!currentUser || sending}
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />

        <button
  type="submit"
  disabled={sending || !message.trim()}
  onClick={() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
    }
  }}
  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
>
  {sending ? "Sending..." : "Send"}
</button>
      </form>
    </section>
  );
};

export default FanChat;
