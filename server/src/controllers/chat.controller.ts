import { getIO } from "../socket/socket";
import type { Request, Response } from "express";
import mongoose from "mongoose";
import Match from "../models/match.model";
import User from "../models/user.model";
import ChatMessage from "../models/chatMessage.model";
import { moderateChatMessage } from "../services/chatModeration.service";

const getAuthenticatedUserId = (req: Request): string | null => {
  const userId = req.auth?.userId;

  return userId && mongoose.isValidObjectId(userId) ? userId : null;
};


// GET /api/matches/:matchId/chat
export const getChatMessages = async (
  req: Request<{ matchId: string }>,
  res: Response,
): Promise<void> => {
  try {
    const { matchId } = req.params;

    if (!mongoose.isValidObjectId(matchId)) {
      res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
      return;
    }

    const matchExists = await Match.exists({ _id: matchId });

    if (!matchExists) {
      res.status(404).json({
        success: false,
        message: "Match not found",
      });
      return;
    }

    const requestedLimit = Number(req.query.limit ?? 50);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(Math.floor(requestedLimit), 1), 100)
      : 50;

    const messages = await ChatMessage.find({ matchId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.status(200).json({
      success: true,
      messages: messages.reverse(),
    });
  } catch (error) {
    console.error("[Chat] Get messages error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch chat messages",
    });
  }
};

// POST /api/matches/:matchId/chat
export const sendChatMessage = async (
  req: Request<{ matchId: string }>,
  res: Response,
): Promise<void> => {
  try {
    const { matchId } = req.params;
    const userId = getAuthenticatedUserId(req);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    if (!mongoose.isValidObjectId(matchId)) {
      res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
      return;
    }

    const matchExists = await Match.exists({ _id: matchId });

    if (!matchExists) {
      res.status(404).json({
        success: false,
        message: "Match not found",
      });
      return;
    }

    const message =
      typeof req.body?.message === "string"
        ? req.body.message.trim()
        : "";

    if (!message) {
      res.status(400).json({
        success: false,
        message: "Message cannot be empty",
      });
      return;
    }

    if (message.length > 500) {
      res.status(400).json({
        success: false,
        message: "Message cannot exceed 500 characters",
      });
      return;
    }

    const user = await User.findById(userId).select("username");

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }


    // AI moderation before saving or broadcasting
    let moderation;

    try {
      moderation = await moderateChatMessage(message);
    } catch (error) {
      console.error("Chat moderation service error:", error);

      res.status(503).json({
        success: false,
        message:
          "Chat moderation is temporarily unavailable. Please try again.",
      });

      return;
    }

    if (!moderation.allowed) {
      res.status(400).json({
        success: false,
        message: "Your message was blocked by AI moderation.",
        category: moderation.category,
      });

      return;
    }


  
const chatMessage = await ChatMessage.create({
  matchId,
  userId,
  username: user.username,
  message,
});

const chatPayload = {
  _id: chatMessage._id.toString(),
  matchId: chatMessage.matchId.toString(),
  userId: chatMessage.userId.toString(),
  username: chatMessage.username,
  message: chatMessage.message,
  createdAt: chatMessage.createdAt.toISOString(),
};

// Broadcast to everyone in this match's room
(getIO().to(`match:${chatPayload.matchId}`) as unknown as {
  emit(event: string, payload: typeof chatPayload): void;
}).emit("chat:newMessage", chatPayload);


    res.status(201).json({
      success: true,
      message: "Chat message sent successfully",
      chatMessage,
    });
  } catch (error) {
    console.error("[Chat] Send message error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to send chat message",
    });
  }
};
