import type { Request, Response } from "express";
import mongoose from "mongoose";
import Match from "../models/match.model";
import Prediction from "../models/prediction.model";
import {
  getLeaderboard,
  settleOverPredictions,
} from "../services/prediction.service";

export const createPrediction = async (
  req: Request<{ matchId: string }>,
  res: Response
): Promise<void> => {
  try {
    const { matchId } = req.params;
    if (!mongoose.isValidObjectId(matchId)) {
      res.status(400).json({ success: false, message: "Invalid match ID" });
      return;
    }
    if (!req.auth) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    const predictedRuns = Number(req.body?.predictedRuns);
    if (!Number.isInteger(predictedRuns) || predictedRuns < 0 || predictedRuns > 60) {
      res.status(400).json({
        success: false,
        message: "Predicted runs must be an integer between 0 and 60",
      });
      return;
    }

    const match = await Match.findById(matchId);
    if (!match) {
      res.status(404).json({ success: false, message: "Match not found" });
      return;
    }
    if (match.status !== "live") {
      res.status(409).json({
        success: false,
        message: "Predictions can only be made for live matches",
      });
      return;
    }

    const innings = match.currentInnings;
    const overNumber = Math.floor(match.legalBalls / 6);
    const prediction = await Prediction.create({
      matchId: match._id,
      userId: req.auth.userId,
      innings,
      overNumber,
      predictedRuns,
    });

    res.status(201).json({
      success: true,
      prediction,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "You already submitted a prediction for this over",
      });
      return;
    }

    console.error("Create prediction error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create prediction",
    });
  }
};

export const settlePredictions = async (
  req: Request<{
    matchId: string;
    innings: string;
    overNumber: string;
  }>,
  res: Response
): Promise<void> => {
  try {
    const { matchId, innings: inningsParam, overNumber: overNumberParam } = req.params;
    if (!mongoose.isValidObjectId(matchId)) {
      res.status(400).json({ success: false, message: "Invalid match ID" });
      return;
    }

    const innings = Number(inningsParam);
    const overNumber = Number(overNumberParam);
    if (!Number.isInteger(innings) || innings < 1 || innings > 2 ||
        !Number.isInteger(overNumber) || overNumber < 0) {
      res.status(400).json({ success: false, message: "Invalid innings or over" });
      return;
    }

    const result = await settleOverPredictions(matchId, innings, overNumber);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to settle predictions";
    if (message === "Match not found") {
      res.status(404).json({ success: false, message });
      return;
    }
    if (message === "The over is not complete yet") {
      res.status(409).json({ success: false, message });
      return;
    }

    console.error("Settle predictions error:", error);
    res.status(500).json({ success: false, message: "Failed to settle predictions" });
  }
};

export const leaderboard = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const users = await getLeaderboard();
    res.status(200).json({ success: true, leaderboard: users });
  } catch (error) {
    console.error("Leaderboard error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch leaderboard",
    });
  }
};
