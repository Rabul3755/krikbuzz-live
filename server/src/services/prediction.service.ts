
import Ball from "../models/ball.model";
import Prediction from "../models/prediction.model";
import User from "../models/user.model";
import Match from "../models/match.model";

const getRunsBucket = (runs: number): number => {
  if (runs <= 5) return 0;
  if (runs <= 10) return 1;
  if (runs <= 15) return 2;
  if (runs <= 20) return 3;
  return 4;
};

const getPoints = (
  predictedBucket: number,
  actualBucket: number,
): number => {
  if (predictedBucket === actualBucket) {
    return 10;
  }

  if (Math.abs(predictedBucket - actualBucket) === 1) {
    return 3;
  }

  return 0;
};

export const settleOverPredictions = async (
  matchId: string,
  innings: number,
  overNumber: number,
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

  if (balls.length === 0) {
    throw new Error("No deliveries found for this over");
  }

  const legalBalls = balls.filter(
    (ball) => ball.isLegalDelivery,
  ).length;

  const isInningsComplete =
    legalBalls >= 6 ||
    (overNumber + 1 >= match.maxOvers && legalBalls > 0) ||
    (match.status === "completed" && balls.length > 0);

  if (!isInningsComplete) {
    throw new Error("The over is not complete yet");
  }

  const actualRuns = balls.reduce(
    (sum, ball) => sum + ball.totalRuns,
    0,
  );

  const actualBucket = getRunsBucket(actualRuns);

  const pendingPredictions = await Prediction.find({
    matchId,
    innings,
    overNumber,
    status: "pending",
  });

  let settledCount = 0;

  for (const prediction of pendingPredictions) {
    const pointsAwarded = getPoints(
      prediction.predictedBucket,
      actualBucket,
    );

    // Atomic claim: a prediction can only be settled once.
    const claimedPrediction = await Prediction.findOneAndUpdate(
      {
        _id: prediction._id,
        status: "pending",
      },
      {
        $set: {
          status: "settled",
          actualRuns,
          actualBucket,
          pointsAwarded,
        },
      },
      { returnDocument: "after" },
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
    actualBucket,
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
