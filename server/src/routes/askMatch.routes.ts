
import { Router } from "express";
import authenticate from "../middleware/auth.middleware";
import chatRateLimit from "../middleware/chatRateLimit.middleware";
import askMatchController from "../controllers/askMatch.controller";

const router = Router();

router.post(
  "/:matchId/ask",
  authenticate,
  chatRateLimit,
  askMatchController
);

export default router;
