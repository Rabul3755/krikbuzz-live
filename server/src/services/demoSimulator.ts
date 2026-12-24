
import mongoose from "mongoose";
import Match from "../models/match.model";
import Ball from "../models/ball.model";
import {
  calculateDelivery,
  type DeliveryInput,
  type InningsScore,
} from "./matchEngine";

const matchLocks = new Map<string, Promise<void>>();

const withMatchLock = async <T>(
  matchId: string,
  operation: () => Promise<T>
): Promise<T> => {
  const previous = matchLocks.get(matchId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });

  matchLocks.set(matchId, current);
  await previous;

  try {
    return await operation();
  } finally {
    release();
    if (matchLocks.get(matchId) === current) {
      matchLocks.delete(matchId);
    }
  }
};

const generateRandomDelivery = (): DeliveryInput => {
  const random = Math.random();

  // A wide occurs occasionally.
  if (random < 0.08) {
    return {
      batterRuns: 0,
      extraRuns: 1,
      extraType: "wide",
      isWicket: false,
    };
  }

  // A no-ball occurs occasionally.
  if (random < 0.12) {
    return {
      batterRuns: Math.random() < 0.5 ? 0 : 1,
      extraRuns: 1,
      extraType: "no-ball",
      isWicket: false,
    };
  }

  // A wicket occurs on a legal delivery.
  if (random < 0.18) {
    return {
      batterRuns: 0,
      extraRuns: 0,
      extraType: "none",
      isWicket: true,
      wicketType: "bowled",
    };
  }

  const runOptions = [0, 0, 0, 1, 1, 2, 2, 3, 4, 4, 6];
  const batterRuns =
    runOptions[Math.floor(Math.random() * runOptions.length)];

  return {
    batterRuns,
    extraRuns: 0,
    extraType: "none",
    isWicket: false,
  };
};

const simulateNextBall = async (matchId: string) => {
  const canonicalMatchId = new mongoose.Types.ObjectId(matchId).toHexString();
  return withMatchLock(canonicalMatchId, async () => {
    const session = await mongoose.startSession();

    try {
      let response:
        | {
            matchId: string;
            innings: number;
            score: string;
            overs: string;
            match: {
              title: string;
              teamA: string;
              teamB: string;
              status: "upcoming" | "live" | "completed";
              currentInnings: number;
              runs: number;
              wickets: number;
              legalBalls: number;
              totalDeliveries: number;
            };
            ball: unknown;
            delivery: {
              sequence: number;
              batterRuns: number;
              extraRuns: number;
              totalRuns: number;
              isWicket: boolean;
              isLegalDelivery: boolean;
            };
          }
        | undefined;

      await session.withTransaction(async () => {
        const match = await Match.findById(canonicalMatchId).session(session);

        if (!match) {
          throw new Error("Match not found");
        }

        if (match.status !== "live") {
          throw new Error("Match is not live");
        }

        if (match.wickets >= 10) {
          throw new Error("The innings has ended");
        }

        const currentScore: InningsScore = {
          runs: match.runs,
          wickets: match.wickets,
          legalBalls: match.legalBalls,
          totalDeliveries: match.totalDeliveries,
        };

        const input = generateRandomDelivery();
        const result = calculateDelivery(currentScore, input);

        const ball = {
          matchId: match._id,
          innings: match.currentInnings,
          sequence: result.sequence,
          overNumber: result.overNumber,
          ballNumber: result.ballNumber,
          batter: "Demo Batter",
          bowler: "Demo Bowler",
          batterRuns: result.batterRuns,
          extraRuns: result.extraRuns,
          extraType: input.extraType,
          totalRuns: result.totalRuns,
          isWicket: result.isWicket,
          wicketType: result.wicketType,
          isLegalDelivery: result.isLegalDelivery,
        };

        const [createdBall] = await Ball.create([ball], { session });

        match.runs = result.updatedScore.runs;
        match.wickets = result.updatedScore.wickets;
        match.legalBalls = result.updatedScore.legalBalls;
        match.totalDeliveries = result.updatedScore.totalDeliveries;

        await match.save({ session });

        response = {
          matchId: match.id,
          innings: match.currentInnings,
          score: `${match.runs}/${match.wickets}`,
          overs: `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`,
          match: {
            title: match.title,
            teamA: match.teamA,
            teamB: match.teamB,
            status: match.status,
            currentInnings: match.currentInnings,
            runs: match.runs,
            wickets: match.wickets,
            legalBalls: match.legalBalls,
            totalDeliveries: match.totalDeliveries,
          },
          ball: createdBall.toObject(),
          delivery: {
            sequence: result.sequence,
            batterRuns: result.batterRuns,
            extraRuns: result.extraRuns,
            totalRuns: result.totalRuns,
            isWicket: result.isWicket,
            isLegalDelivery: result.isLegalDelivery,
          },
        };
      });

      if (!response) {
        throw new Error("Failed to simulate delivery");
      }

      return response;
    } finally {
      await session.endSession();
    }
  });
};

export default simulateNextBall;
