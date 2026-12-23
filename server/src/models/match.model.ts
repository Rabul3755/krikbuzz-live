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
  },
  {
    timestamps: true,
  },
);

const Match = mongoose.model<IMatch>("Match", matchSchema);

export default Match;
