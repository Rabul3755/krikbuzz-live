
import type { Request, Response } from "express";
import mongoose from "mongoose";
import Match from "../models/match.model";
import Ball from "../models/ball.model";
import Prediction from "../models/prediction.model";
import { settleOverPredictions, getLeaderboard } from "../services/prediction.service";

interface CreatePredictionBody {
  predictedRuns: number;
}

const createPrediction = async (
  req: Request<{ matchId: string }, {}, CreatePredictionBody>,
  res: Response
): Promise<void> => {
  try {
    const { matchId } = req.params;
    const predictedRuns = req.body?.predictedRuns;
    const userId = req.auth?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    if (!mongoose.isValidObjectId(matchId)) {
      res.status(400).json({ success: false, message: "Invalid match ID" });
      return;
    }

    if (
  !Number.isInteger(predictedRuns) ||
  predictedRuns < 0 ||
  predictedRuns > 60
) {
  res.status(400).json({
    success: false,
    message: "predictedRuns must be an integer between 0 and 60",
  });
  return;
}

    const match = await Match.findById(matchId);

    if (!match) {
      res.status(404).json({ success: false, message: "Match not found" });
      return;
    }

    if (match.status !== "live") {
      res.status(400).json({
        success: false,
        message: "Predictions are only allowed during live matches",
      });
      return;
    }

    const innings = match.currentInnings;
    const currentOver = Math.floor(match.legalBalls / 6);

    // If the current over has already begun, target the following over.
    const currentOverHasStarted = await Ball.exists({
      matchId,
      innings,
      overNumber: currentOver,
    });

    const overNumber = currentOverHasStarted
      ? currentOver + 1
      : currentOver;

    if (overNumber >= match.maxOvers) {
      res.status(400).json({
        success: false,
        message: "No upcoming over is available for prediction",
      });
      return;
    }

    const overAlreadyStarted = await Ball.exists({
      matchId,
      innings,
      overNumber,
    });

    if (overAlreadyStarted) {
      res.status(400).json({
        success: false,
        message: "Predictions for this over are locked",
      });
      return;
    }

    const prediction = await Prediction.create({
      matchId,
      userId,
      innings,
      overNumber,
      predictedRuns,
    });

    res.status(201).json({
      success: true,
      message: "Prediction submitted successfully",
      prediction,
    });
  } catch (error: unknown) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "You have already predicted for this over",
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Server error",
    });
  }
};

const settlePredictions = async (
  req: Request<{
    matchId: string;
    innings: string;
    overNumber: string;
  }>,
  res: Response
): Promise<void> => {
  try {
    if (req.auth?.role !== "admin") {
      res.status(403).json({ success: false, message: "Admin access required" });
      return;
    }

    const { matchId, innings, overNumber } = req.params;

    if (
      !mongoose.isValidObjectId(matchId) ||
      !Number.isInteger(Number(innings)) ||
      !Number.isInteger(Number(overNumber)) ||
      Number(innings) < 1 ||
      Number(innings) > 2 ||
      Number(overNumber) < 0
    ) {
      res.status(400).json({ success: false, message: "Invalid parameters" });
      return;
    }

    const result = await settleOverPredictions(
      matchId,
      Number(innings),
      Number(overNumber)
    );

    res.status(200).json({ success: true, result });
  } catch (error: unknown) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Settlement failed",
    });
  }
};

const leaderboard = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const requestedLimit = Number(req.query.limit ?? 10);
    const limit =
      Number.isInteger(requestedLimit) && requestedLimit > 0
        ? Math.min(requestedLimit, 100)
        : 10;

    const users = await getLeaderboard(limit);

    res.status(200).json({
      success: true,
      leaderboard: users,
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to fetch leaderboard",
    });
  }
};

export { createPrediction, settlePredictions, leaderboard };
