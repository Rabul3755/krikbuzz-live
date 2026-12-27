
import mongoose, { Document, Schema } from "mongoose";

export type PredictionStatus = "pending" | "settled";

export interface IPrediction extends Document {
  matchId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  innings: number;
  overNumber: number;
  predictedBucket: number;
  actualRuns?: number;
  actualBucket?: number;
  pointsAwarded: number;
  status: PredictionStatus;
  createdAt: Date;
  updatedAt: Date;
}

const predictionSchema = new Schema<IPrediction>(
  {
    matchId: {
      type: Schema.Types.ObjectId,
      ref: "Match",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    innings: {
      type: Number,
      required: true,
      min: 1,
      max: 2,
    },
    overNumber: {
      type: Number,
      required: true,
      min: 0,
    },
    predictedBucket: {
      type: Number,
      required: true,
      min: 0,
      max: 4,
    },
    actualRuns: {
      type: Number,
      min: 0,
    },
    actualBucket: {
      type: Number,
      min: 0,
      max: 4,
    },
    pointsAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ["pending", "settled"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  },
);

predictionSchema.index(
  { matchId: 1, userId: 1, innings: 1, overNumber: 1 },
  { unique: true },
);

predictionSchema.index({ matchId: 1, status: 1 });

const Prediction = mongoose.model<IPrediction>(
  "Prediction",
  predictionSchema,
);

export default Prediction;
