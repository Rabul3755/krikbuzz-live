
import type { Request, Response } from "express";
import mongoose from "mongoose";
import simulateNextBall from "../services/demoSimulator";

const simulateBall = async (
  req: Request<{ matchId: string }>,
  res: Response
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

    const result = await simulateNextBall(matchId);

    res.status(200).json({
      success: true,
      message: "Delivery simulated successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal server error";

    if (message === "Match not found") {
      res.status(404).json({
        success: false,
        message,
      });
      return;
    }

    if (
      message === "Match is not live" ||
      message === "The innings has ended"
    ) {
      res.status(409).json({
        success: false,
        message,
      });
      return;
    }

    console.error("Simulator error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to simulate delivery",
    });
  }
};

export { simulateBall };
