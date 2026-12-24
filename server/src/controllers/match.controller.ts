import { Request, Response } from "express";
import mongoose from "mongoose";
import Match from "../models/match.model";
import Ball from "../models/ball.model";
import { getIO } from "../socket/socket";

// GET /api/matches
export const getAllMatches = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: matches.length,
      matches,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch matches",
    });
  }
};

// GET /api/matches/:matchId
export const getMatchById = async (
  req: Request,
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

    const match = await Match.findById(matchId);

    if (!match) {
      res.status(404).json({
        success: false,
        message: "Match not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      match,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch match",
    });
  }
};

// GET /api/matches/:matchId/scoreboard
export const getScoreboard = async (
  req: Request,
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

    const match = await Match.findById(matchId);

    if (!match) {
      res.status(404).json({
        success: false,
        message: "Match not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      scoreboard: {
        matchId: match._id,
        teamA: match.teamA,
        teamB: match.teamB,
        status: match.status,
        currentInnings: match.currentInnings,
        runs: match.runs,
        wickets: match.wickets,
        legalBalls: match.legalBalls,
        totalDeliveries: match.totalDeliveries,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch scoreboard",
    });
  }
};

// GET /api/matches/:matchId/balls
export const getBallHistory = async (
  req: Request,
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

    const matchExists = await Match.exists({ _id: matchId });

    if (!matchExists) {
      res.status(404).json({
        success: false,
        message: "Match not found",
      });
      return;
    }

    const balls = await Ball.find({ matchId }).sort({ sequence: 1 });

    res.status(200).json({
      success: true,
      count: balls.length,
      balls,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch ball history",
    });
  }
};

// POST /api/admin/matches
export const createMatch = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { title, teamA, teamB } = req.body;

    if (!title || !teamA || !teamB) {
      res.status(400).json({
        success: false,
        message: "Title, teamA, and teamB are required",
      });
      return;
    }

    if (teamA === teamB) {
      res.status(400).json({
        success: false,
        message: "Teams must be different",
      });
      return;
    }

    const match = await Match.create({
      title,
      teamA,
      teamB,
      status: "upcoming",
      currentInnings: 1,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      totalDeliveries: 0,
    });

    res.status(201).json({
      success: true,
      message: "Match created successfully",
      match,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create match",
    });
  }
};

// PATCH /api/admin/matches/:matchId/start
export const startMatch = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const matchIdParam = req.params.matchId;
    if (typeof matchIdParam !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
      return;
    }
    const matchId = matchIdParam;

    if (!mongoose.isValidObjectId(matchId)) {
      res.status(400).json({
        success: false,
        message: "Invalid match ID",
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

    if (match.status !== "upcoming") {
      res.status(409).json({
        success: false,
        message: "Only upcoming matches can be started",
      });
      return;
    }

    match.status = "live";
    await match.save();
    const canonicalMatchId = match.id;

    getIO().to(`match:${canonicalMatchId}`).emit("match:statusUpdate", {
      matchId: canonicalMatchId,
      status: "live",
    });

    res.status(200).json({
      success: true,
      message: "Match started successfully",
      match,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to start match",
    });
  }
};

// PATCH /api/admin/matches/:matchId/complete
export const completeMatch = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const matchIdParam = req.params.matchId;
    if (typeof matchIdParam !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
      return;
    }
    const matchId = matchIdParam;

    if (!mongoose.isValidObjectId(matchId)) {
      res.status(400).json({
        success: false,
        message: "Invalid match ID",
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
        message: "Only live matches can be completed",
      });
      return;
    }

    match.status = "completed";
    await match.save();
    const canonicalMatchId = match.id;

    getIO().to(`match:${canonicalMatchId}`).emit("match:statusUpdate", {
      matchId: canonicalMatchId,
      status: "completed",
    });

    res.status(200).json({
      success: true,
      message: "Match completed successfully",
      match,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to complete match",
    });
  }
};