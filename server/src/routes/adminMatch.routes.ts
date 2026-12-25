import { Router } from "express";

import {
  createMatch,
  startMatch,
  completeMatch,
} from "../controllers/match.controller";

import authenticate from "../middleware/auth.middleware";
import authorizeRoles from "../middleware/role.middleware";
import {
  recordDelivery,
  undoLastDelivery,
} from "../controllers/scoring.controller";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("admin"));

router.post("/matches", createMatch);

router.patch("/matches/:matchId/start", startMatch);
router.patch("/matches/:matchId/complete", completeMatch);
router.post("/matches/:matchId/balls", recordDelivery);

router.delete("/matches/:matchId/balls/last", undoLastDelivery);
export default router;