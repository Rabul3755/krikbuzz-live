
import type { Request, Response } from "express";
import mongoose from "mongoose";

import Match from "../models/match.model";
import Ball from "../models/ball.model";
import { calculateDelivery } from "../services/matchEngine";
import { getIO } from "../socket/socket";

const scoreLock = new Map<string, Promise<void>>();

const withScoreLock = async <T>(
  matchId: string,
  operation: () => Promise<T>
): Promise<T> => {
  const previous = scoreLock.get(matchId) ?? Promise.resolve();

  let release!: () => void;

  const current = new Promise<void>((resolve) => {
    release = resolve;
  });

  scoreLock.set(matchId, current);

  await previous;

  try {
    return await operation();
  } finally {
    release();

    if (scoreLock.get(matchId) === current) {
      scoreLock.delete(matchId);
    }
  }
};

const getMatchPayload = (match: InstanceType<typeof Match>) => ({
  matchId: match.id,
  title: match.title,
  teamA: match.teamA,
  teamB: match.teamB,
  status: match.status,
  currentInnings: match.currentInnings,
  runs: match.runs,
  wickets: match.wickets,
  legalBalls: match.legalBalls,
  totalDeliveries: match.totalDeliveries,
  firstInningsRuns: match.firstInningsRuns,
  target: match.target,
  result: match.result,
  maxOvers: match.maxOvers,
});

export const recordDelivery = async (
  req: Request,
  res: Response
): Promise<void> => {
  const matchId = req.params.matchId;

  if (
    typeof matchId !== "string" ||
    !mongoose.isValidObjectId(matchId)
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid match ID",
    });
    return;
  }

  const {
    batter,
    bowler,
    batterRuns,
    extraRuns,
    extraType,
    isWicket,
    wicketType,
  } = req.body;

  if (
    typeof batter !== "string" ||
    !batter.trim() ||
    typeof bowler !== "string" ||
    !bowler.trim()
  ) {
    res.status(400).json({
      success: false,
      message: "Batter and bowler names are required",
    });
    return;
  }

  try {
    const result = await withScoreLock(matchId, async () => {
      const session = await mongoose.startSession();

      try {
        let payload: any;

        await session.withTransaction(async () => {
          const match = await Match.findById(matchId).session(session);

          if (!match) {
            throw new Error("Match not found");
          }

          if (match.status !== "live") {
            throw new Error("Match is not live");
          }

          const currentScore = {
            runs: match.runs,
            wickets: match.wickets,
            legalBalls: match.legalBalls,
            totalDeliveries: match.totalDeliveries,
          };

          const deliveryResult = calculateDelivery(currentScore, {
            batterRuns,
            extraRuns,
            extraType,
            isWicket,
            wicketType,
          });

          const [createdBall] = await Ball.create(
            [
              {
                matchId: match._id,
                innings: match.currentInnings,
                sequence: deliveryResult.sequence,
                overNumber: deliveryResult.overNumber,
                ballNumber: deliveryResult.ballNumber,
                batter: batter.trim(),
                bowler: bowler.trim(),
                batterRuns: deliveryResult.batterRuns,
                extraRuns: deliveryResult.extraRuns,
                extraType,
                totalRuns: deliveryResult.totalRuns,
                isWicket: deliveryResult.isWicket,
                wicketType: deliveryResult.wicketType,
                isLegalDelivery: deliveryResult.isLegalDelivery,
              },
            ],
            { session }
          );

          // Update the current innings score.
          match.runs = deliveryResult.updatedScore.runs;
          match.wickets = deliveryResult.updatedScore.wickets;
          match.legalBalls = deliveryResult.updatedScore.legalBalls;
          match.totalDeliveries =
            deliveryResult.updatedScore.totalDeliveries;

          const inningsLimitReached =
            match.legalBalls >= match.maxOvers * 6;

          const inningsComplete =
            match.wickets >= 10 || inningsLimitReached;

          // FIRST INNINGS COMPLETION
          if (
            match.currentInnings === 1 &&
            inningsComplete
          ) {
            // Store first innings score.
            match.firstInningsRuns = match.runs;

            // Calculate second innings target.
            match.target = match.firstInningsRuns + 1;

            // Transition to second innings.
            match.currentInnings = 2;
            match.runs = 0;
            match.wickets = 0;
            match.legalBalls = 0;
            match.totalDeliveries = 0;

            // Match remains live.
            match.status = "live";
            match.result = "";
          }

          // SECOND INNINGS / CHASE
          else if (match.currentInnings === 2) {
            // Chasing team reaches the target.
            if (match.runs >= match.target) {
              const wicketsRemaining = 10 - match.wickets;

              match.status = "completed";

              match.result =
                `${match.teamB} won by ${wicketsRemaining} wickets`;
            }

            // Chasing team finishes its innings below target.
            else if (inningsComplete) {
              const runsMargin =
                match.firstInningsRuns - match.runs;

              match.status = "completed";

              if (runsMargin === 0) {
                match.result = "Match tied";
              } else {
                match.result =
                  `${match.teamA} won by ${runsMargin} runs`;
              }
            }
          }

          await match.save({ session });

          payload = {
            matchId: match.id,
            match: getMatchPayload(match),
            ball: createdBall.toObject(),
          };
        });

        return payload;
      } finally {
        await session.endSession();
      }
    });

    const io = getIO();
    const room = `match:${result.matchId}`;

    io.to(room).emit("match:scoreUpdate", result.match);
    io.to(room).emit("match:ballUpdate", result.ball);

    // Notify clients if the match has finished.
    if (result.match.status === "completed") {
      io.to(room).emit("match:statusUpdate", {
        matchId: result.matchId,
        status: "completed",
      });
    }

    res.status(201).json({
      success: true,
      message: "Delivery recorded successfully",
      ...result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to record delivery";

    const status =
      message === "Match not found"
        ? 404
        : message === "Match is not live"
          ? 409
          : 400;

    res.status(status).json({
      success: false,
      message,
    });
  }
};

export const undoLastDelivery = async (
  req: Request,
  res: Response
): Promise<void> => {
  const matchId = req.params.matchId;

  if (
    typeof matchId !== "string" ||
    !mongoose.isValidObjectId(matchId)
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid match ID",
    });
    return;
  }

  try {
    const result = await withScoreLock(matchId, async () => {
      const session = await mongoose.startSession();

      try {
        let payload: any;

        await session.withTransaction(async () => {
          const match = await Match.findById(matchId).session(session);

          if (!match) {
            throw new Error("Match not found");
          }

          if (match.status !== "live") {
            throw new Error(
              "Only live matches can undo a delivery"
            );
          }

          const lastBall = await Ball.findOne({
            matchId,
            innings: match.currentInnings,
          })
            .sort({ sequence: -1 })
            .session(session);

          if (!lastBall) {
            throw new Error("No delivery to undo");
          }

          await Ball.deleteOne({
            _id: lastBall._id,
          }).session(session);

          const remainingBalls = await Ball.find({
            matchId,
            innings: match.currentInnings,
          }).session(session);

          match.runs = remainingBalls.reduce(
            (sum, ball) => sum + ball.totalRuns,
            0
          );

          match.wickets = remainingBalls.filter(
            (ball) => ball.isWicket
          ).length;

          match.legalBalls = remainingBalls.filter(
            (ball) => ball.isLegalDelivery
          ).length;

          match.totalDeliveries = remainingBalls.length;

          // Recalculate target for the second innings.
          if (match.currentInnings === 2) {
            match.target = match.firstInningsRuns + 1;
          }

          await match.save({ session });

          payload = {
            matchId: match.id,
            match: getMatchPayload(match),
            removedBallId: lastBall.id,
          };
        });

        return payload;
      } finally {
        await session.endSession();
      }
    });

    const io = getIO();
    const room = `match:${result.matchId}`;

    io.to(room).emit("match:scoreUpdate", result.match);

    const emitBallRemoved = io.to(room).emit as unknown as (
      event: string,
      payload: { matchId: string; ballId: string }
    ) => void;

    emitBallRemoved("match:ballRemoved", {
      matchId: result.matchId,
      ballId: result.removedBallId,
    });

    res.status(200).json({
      success: true,
      message: "Last delivery undone successfully",
      ...result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to undo delivery";

    const status =
      message === "Match not found" ||
      message === "No delivery to undo"
        ? 404
        : message.includes("Only live matches")
          ? 409
          : 400;

    res.status(status).json({
      success: false,
      message,
    });
  }
};
