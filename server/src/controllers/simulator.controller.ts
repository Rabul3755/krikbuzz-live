import type { Request, Response } from "express";
import mongoose from "mongoose";
import simulateNextBall from "../services/demoSimulator";
import { getIO } from "../socket/socket";

const simulateBall = async (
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

    const result = await simulateNextBall(matchId);
    const io = getIO();
    const canonicalMatchId = result.matchId;
    const roomName = `match:${canonicalMatchId}`;

    io.to(roomName).emit("match:scoreUpdate", {
      matchId: canonicalMatchId,
      title: result.match.title,
      teamA: result.match.teamA,
      teamB: result.match.teamB,
      status: result.match.status,
      currentInnings: result.match.currentInnings,
      runs: result.match.runs,
      wickets: result.match.wickets,
      legalBalls: result.match.legalBalls,
      totalDeliveries: result.match.totalDeliveries,
    });

    const ball = result.ball as {
      _id: mongoose.Types.ObjectId;
      matchId: mongoose.Types.ObjectId;
      sequence: number;
      innings: number;
      overNumber: number;
      ballNumber: number;
      batter: string;
      bowler: string;
      batterRuns: number;
      extraRuns: number;
      extraType: "none" | "wide" | "no-ball" | "bye" | "leg-bye";
      totalRuns: number;
      isWicket: boolean;
      wicketType?: string;
      isLegalDelivery: boolean;
    };

    io.to(roomName).emit("match:ballUpdate", {
      ...ball,
      _id: ball._id.toString(),
      matchId: canonicalMatchId,
    });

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
