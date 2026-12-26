
import type { Request, Response } from "express";
import mongoose from "mongoose";
import askMatch from "../services/askMatch.service";

interface AskMatchBody {
  question: string;
}

const askMatchController = async (
  req: Request<{ matchId: string }, {}, AskMatchBody>,
  res: Response
): Promise<void> => {
  try {
    const { matchId } = req.params;
    const { question } = req.body;

    if (!mongoose.isValidObjectId(matchId)) {
      res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
      return;
    }

    if (typeof question !== "string" || !question.trim()) {
      res.status(400).json({
        success: false,
        message: "Question is required",
      });
      return;
    }

    if (question.trim().length > 500) {
      res.status(400).json({
        success: false,
        message: "Question must be 500 characters or less",
      });
      return;
    }

    const answer = await askMatch({
      matchId,
      question: question.trim(),
    });

    res.status(200).json({
      success: true,
      question: question.trim(),
      answer,
    });
  } catch (error) {
    console.error("Ask Match error:", error);

    const message =
      error instanceof Error ? error.message : "Failed to answer question";

    if (message === "Match not found") {
      res.status(404).json({
        success: false,
        message,
      });
      return;
    }

    if (message === "GROQ_API_KEY is not configured") {
      res.status(503).json({
        success: false,
        message: "AI service is not configured",
      });
      return;
    }

    res.status(502).json({
      success: false,
      message: "AI assistant is temporarily unavailable",
    });
  }
};

export default askMatchController;
