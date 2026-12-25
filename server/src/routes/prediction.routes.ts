
import { Router } from "express";
import authenticate from "../middleware/auth.middleware";
import authorizeRoles from "../middleware/role.middleware";
import {
  createPrediction,
  settlePredictions,
  leaderboard,
} from "../controllers/prediction.controller";

const predictionRouter = Router();

predictionRouter.post(
  "/matches/:matchId/predictions",
  authenticate,
  createPrediction
);

predictionRouter.post(
  "/matches/:matchId/innings/:innings/overs/:overNumber/settle",
  authenticate,
  authorizeRoles("admin"),
  settlePredictions
);

predictionRouter.get("/leaderboard", leaderboard);

export default predictionRouter;
