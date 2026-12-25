import mongoose, { Document, Schema } from "mongoose";

export type MatchStatus = "upcoming" | "live" | "completed";

export interface IMatch extends Document {
  title: string;
  teamA: string;
  teamB: string;
  status: MatchStatus;
  currentInnings: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  totalDeliveries: number;
  createdAt: Date;
  updatedAt: Date;
  firstInningsRuns: number;
  target: number;
  result: string;
  maxOvers: number;
}

const matchSchema = new Schema<IMatch>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    teamA: {
      type: String,
      required: true,
      trim: true,
    },

    teamB: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming",
    },

    currentInnings: {
      type: Number,
      default: 1,
      min: 1,
      max: 2,
    },

    runs: {
      type: Number,
      default: 0,
      min: 0,
    },

    wickets: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },
    legalBalls: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalDeliveries: {
      type: Number,
      default: 0,
      min: 0,
    },

    firstInningsRuns: {
      type: Number,
      default: 0,
      min: 0,
    },

    target: {
      type: Number,
      default: 0,
      min: 0,
    },

    result: {
      type: String,
      default: "",
      trim: true,
    },

    maxOvers: {
      type: Number,
      default: 20,
      min: 1,
    },
  },
  {
    timestamps: true,
  },
);

const Match = mongoose.model<IMatch>("Match", matchSchema);

export default Match;
