
import mongoose, { Document, Schema } from "mongoose";

export type ExtraType =
  | "none"
  | "wide"
  | "no-ball"
  | "bye"
  | "leg-bye";

export type WicketType =
  | "bowled"
  | "caught"
  | "lbw"
  | "run-out"
  | "stumped"
  | "hit-wicket"
  | "other";

export interface IBall extends Document {
  matchId: mongoose.Types.ObjectId;
  innings: number;
  sequence: number;
  overNumber: number;
  ballNumber: number;
  batter: string;
  bowler: string;
  batterRuns: number;
  extraRuns: number;
  extraType: ExtraType;
  totalRuns: number;
  isWicket: boolean;
  wicketType?: WicketType;
  isLegalDelivery: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ballSchema = new Schema<IBall>(
  {
    matchId: {
      type: Schema.Types.ObjectId,
      ref: "Match",
      required: true,
    },

    innings: {
      type: Number,
      required: true,
      min: 1,
      max: 2,
    },

    sequence: {
      type: Number,
      required: true,
      min: 1,
    },

    overNumber: {
      type: Number,
      required: true,
      min: 0,
    },

    ballNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 6,
    },

    batter: {
      type: String,
      required: true,
    },

    bowler: {
      type: String,
      required: true,
    },

    batterRuns: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    extraRuns: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    extraType: {
      type: String,
      enum: ["none", "wide", "no-ball", "bye", "leg-bye"],
      default: "none",
    },

    totalRuns: {
      type: Number,
      required: true,
      min: 0,
    },

    isWicket: {
      type: Boolean,
      default: false,
    },

    wicketType: {
      type: String,
      enum: [
        "bowled",
        "caught",
        "lbw",
        "run-out",
        "stumped",
        "hit-wicket",
        "other",
      ],
    },

    isLegalDelivery: {
      type: Boolean,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// A sequence number must be unique within a match innings.
ballSchema.index(
  { matchId: 1, innings: 1, sequence: 1 },
  { unique: true }
);

const Ball = mongoose.model<IBall>("Ball", ballSchema);

export default Ball;
