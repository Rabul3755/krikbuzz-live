import mongoose from "mongoose";
import Match from "../models/match.model";
import Ball from "../models/ball.model";
import {
  calculateDelivery,
  type DeliveryInput,
  type InningsScore,
} from "./matchEngine";
import { getIO } from "../socket/socket";
import { DEMO_MATCH_ID } from "../constants/demoMatch";
import {
  broadcastWebSocketBall,
  broadcastWebSocketCommentary,
} from "../socket/webSocket";
import { settleOverPredictions } from "./prediction.service";
import { generateBallCommentary } from "./aiCommentary.service";

const DEMO_INTERVAL_MS = 3000;

const matchLocks = new Map<string, Promise<void>>();

const withMatchLock = async <T>(
  matchId: string,
  operation: () => Promise<T>,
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

  if (random < 0.08) {
    return {
      batterRuns: 0,
      extraRuns: 1,
      extraType: "wide",
      isWicket: false,
    };
  }

  if (random < 0.12) {
    return {
      batterRuns: Math.random() < 0.5 ? 0 : 1,
      extraRuns: 1,
      extraType: "no-ball",
      isWicket: false,
    };
  }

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

/**
 * Creates the permanent demo match if it does not exist.
 */
export const ensureDemoMatch = async (): Promise<void> => {
  await Match.findOneAndUpdate(
    { _id: new mongoose.Types.ObjectId(DEMO_MATCH_ID) },
    {
      $setOnInsert: {
        title: "KrikBuzz Live Demo",
        teamA: "India",
        teamB: "Australia",
        status: "live",
        currentInnings: 1,
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        totalDeliveries: 0,
        firstInningsRuns: 0,
        target: 0,
        result: "",
        maxOvers: 20,
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  );

  console.log(`Demo match initialized: ${DEMO_MATCH_ID}`);
};

const simulateNextBall = async (matchId: string) => {
  const canonicalMatchId =
    new mongoose.Types.ObjectId(matchId).toHexString();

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
        const match = await Match.findById(canonicalMatchId).session(
          session,
        );

        if (!match) {
          throw new Error("Match not found");
        }

        if (match.status !== "live") {
          throw new Error("Match is not live");
        }

        // End-of-innings conditions.
        const inningsEnded =
          match.wickets >= 10 ||
          match.legalBalls >= match.maxOvers * 6 ||
          (match.currentInnings === 2 &&
            match.target > 0 &&
            match.runs >= match.target);

        if (inningsEnded) {
          if (match.currentInnings === 1) {
            // First innings ends; second innings starts.
            match.firstInningsRuns = match.runs;
            match.target = match.runs + 1;
            match.currentInnings = 2;
          } else {
            // Second innings ends; demo cycles into another match.
            match.currentInnings = 1;
            match.firstInningsRuns = 0;
            match.target = 0;
            match.result = "";
          }

          // Reset current innings score.
          // totalDeliveries remains cumulative.
          match.runs = 0;
          match.wickets = 0;
          match.legalBalls = 0;

          await match.save({ session });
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

/**
 * Starts the background demo simulator.
 * This should be called only once after MongoDB is connected.
 */
export const startDemoSimulator = (): void => {
  let simulationRunning = false;

  console.log(
    `Demo simulator started. Interval: ${DEMO_INTERVAL_MS}ms`,
  );

  setInterval(() => {
    if (simulationRunning) {
      return;
    }

    simulationRunning = true;

    void simulateNextBall(DEMO_MATCH_ID)
      .then((result) => {
        const io = getIO();
        const roomName = `match:${result.matchId}`;

        // Broadcast scoreboard update.
        io.to(roomName).emit("match:scoreUpdate", {
          matchId: result.matchId,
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

        // Broadcast ball update to Socket.IO clients.
        io.to(roomName).emit("match:ballUpdate", {
          ...ball,
          _id: ball._id.toString(),
          matchId: result.matchId,
        });

        // Broadcast ball update to WebSocket clients.
        broadcastWebSocketBall(
          result.matchId,
          ball as unknown as Record<string, unknown>,
        );

        console.log(
          `Demo ball #${result.delivery.sequence}: ${result.score} (${result.overs} overs)`,
        );

        // ----------------------------------------------------
        // AI BALL COMMENTARY
        // Generate commentary asynchronously after ball broadcast.
        // This does not block the simulator's next delivery.
        // ----------------------------------------------------
        void generateBallCommentary({
          innings: ball.innings,
          overNumber: ball.overNumber,
          ballNumber: ball.ballNumber,
          batter: ball.batter,
          bowler: ball.bowler,
          batterRuns: ball.batterRuns,
          extraRuns: ball.extraRuns,
          extraType: ball.extraType,
          totalRuns: ball.totalRuns,
          isWicket: ball.isWicket,
          wicketType: ball.wicketType,
          score: result.score,
          overs: result.overs,
          teamA: result.match.teamA,
          teamB: result.match.teamB,
        })
          .then((commentary) => {
            const commentaryPayload = {
              matchId: result.matchId,
              sequence: ball.sequence,
              innings: ball.innings,
              overNumber: ball.overNumber,
              ballNumber: ball.ballNumber,
              commentary,
            };

            // Send AI commentary to Socket.IO clients.
            // The Socket.IO server's typed emit surface does not yet include
            // this event, so use the runtime-compatible emit signature here.
            (
              io as unknown as {
                to(room: string): {
                  emit(event: string, payload: unknown): void;
                };
              }
            )
              .to(roomName)
              .emit("match:commentaryUpdate", commentaryPayload);

            // Send AI commentary to WebSocket clients.
            broadcastWebSocketCommentary(
              result.matchId,
              commentaryPayload,
            );

            console.log(
              `[AI Commentary] ${ball.overNumber}.${ball.ballNumber}: ${commentary}`,
            );
          })
          .catch((error: unknown) => {
            console.error(
              "AI commentary generation failed:",
              error,
            );
          });

        // Prediction settlement debug information.
        console.log(
          `[Prediction Debug] innings=${ball.innings}, ` +
            `over=${ball.overNumber}, ` +
            `ball=${ball.ballNumber}, ` +
            `legal=${ball.isLegalDelivery}`,
        );

        // Automatically settle predictions when an over completes.
        if (ball.isLegalDelivery && ball.ballNumber === 6) {
          console.log(
            `[Prediction] Settlement triggered: innings ${ball.innings}, over ${ball.overNumber}`,
          );

          void settleOverPredictions(
            result.matchId,
            ball.innings,
            ball.overNumber,
          )
            .then((settlement) => {
              console.log(
                `Prediction settlement completed: innings ${settlement.innings}, ` +
                  `over ${settlement.overNumber}, actual runs ${settlement.actualRuns}, ` +
                  `predictions settled ${settlement.settledCount}`,
              );
            })
            .catch((error: unknown) => {
              console.error(
                "Automatic prediction settlement failed:",
                error,
              );
            });
        }
      })
      .catch((error: unknown) => {
        console.error("Demo simulator error:", error);
      })
      .finally(() => {
        simulationRunning = false;
      });
  }, DEMO_INTERVAL_MS);
};

export default simulateNextBall;