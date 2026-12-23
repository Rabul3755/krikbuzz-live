
import { Router } from "express";
import { simulateBall } from "../controllers/simulator.controller";
import authenticate from "../middleware/auth.middleware";
import authorizeRoles from "../middleware/role.middleware";

const simulatorRouter = Router();

simulatorRouter.post(
  "/matches/:matchId/simulate-ball",
  authenticate,
  authorizeRoles("admin"),
  simulateBall
);

export default simulatorRouter;
