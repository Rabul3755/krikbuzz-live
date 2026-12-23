import { Router } from "express";

import {
  getAllMatches,
  getMatchById,
  getScoreboard,
  getBallHistory,
} from "../controllers/match.controller";

const router = Router();

router.get("/", getAllMatches);

router.get("/:matchId/scoreboard", getScoreboard);
router.get("/:matchId/balls", getBallHistory);
router.get("/:matchId", getMatchById);

export default router;