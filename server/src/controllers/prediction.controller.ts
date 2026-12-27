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
      res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
      return;
    }

    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const predictedBucket = Number(req.body?.predictedBucket);

    if (
      !Number.isInteger(predictedBucket) ||
      predictedBucket < 0 ||
      predictedBucket > 4
    ) {
      res.status(400).json({
        success: false,
        message: "Choose a valid runs bucket between 0 and 4",
      });
      return;
    }

    const match = await Match.findById(matchId);

    if (!match) {
      res.status(404).json({
        success: false,
        message: "Match not found",
      });
      return;
    }

    if (match.status !== "live") {
      res.status(409).json({
        success: false,
        message: "Predictions are only available for live matches",
      });
      return;
    }

    // Predict the next over, not the over already in progress.
    const overNumber =
      match.legalBalls === 0
        ? 0
        : Math.floor(match.legalBalls / 6) + 1;

    if (overNumber >= match.maxOvers) {
      res.status(409).json({
        success: false,
        message: "No upcoming over is available for prediction",
      });
      return;
    }

    const prediction = await Prediction.create({
      matchId: match._id,
      userId: req.auth.userId,
      innings: match.currentInnings,
      overNumber,
      predictedBucket,
    });

    res.status(201).json({
      success: true,
      message: `Prediction for over ${overNumber + 1} submitted`,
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
