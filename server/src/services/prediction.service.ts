
import mongoose from "mongoose";
import Ball from "../models/ball.model";
import Prediction from "../models/prediction.model";
import User from "../models/user.model";
import Match from "../models/match.model";

export const settleOverPredictions = async (
  matchId: string,
  innings: number,
  overNumber: number
) => {
  const match = await Match.findById(matchId);

  if (!match) {
    throw new Error("Match not found");
  }

  const balls = await Ball.find({
    matchId,
    innings,
    overNumber,
  }).sort({ sequence: 1 });

  const legalBalls = balls.filter((ball) => ball.isLegalDelivery).length;

  const isInningsComplete =
    match.status === "completed" ||
    legalBalls >= 6 ||
    (overNumber + 1 >= match.maxOvers && legalBalls > 0);

  if (!isInningsComplete) {
    throw new Error("The over is not complete yet");
  }

  const actualRuns = balls.reduce((sum, ball) => sum + ball.totalRuns, 0);

  const pendingPredictions = await Prediction.find({
    matchId,
    innings,
    overNumber,
    status: "pending",
  });

  let settledCount = 0;

  for (const prediction of pendingPredictions) {
    let pointsAwarded = 0;

    if (prediction.predictedRuns === actualRuns) {
      pointsAwarded = 10;
    } else if (Math.abs(prediction.predictedRuns - actualRuns) <= 1) {
      pointsAwarded = 3;
    }

    // Atomically claim settlement to prevent awarding points twice.
    const claimedPrediction = await Prediction.findOneAndUpdate(
      {
        _id: prediction._id,
        status: "pending",
      },
      {
        $set: {
          status: "settled",
          actualRuns,
          pointsAwarded,
        },
      },
      { returnDocument: "after"  }
    );

    if (!claimedPrediction) {
      continue;
    }

    if (pointsAwarded > 0) {
      await User.findByIdAndUpdate(prediction.userId, {
        $inc: { points: pointsAwarded },
      });
    }

    settledCount++;
  }

  return {
    matchId,
    innings,
    overNumber,
    actualRuns,
    settledCount,
  };
};

export const getLeaderboard = async (limit = 10) => {
  return User.find({})
    .select("username points")
    .sort({ points: -1, createdAt: 1 })
    .limit(limit)
    .lean();
};
