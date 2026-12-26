
import { Router } from "express";
import {
  getChatMessages,
  sendChatMessage,
} from "../controllers/chat.controller";
import  authenticate  from "../middleware/auth.middleware";
import chatRateLimit from "../middleware/chatRateLimit.middleware";

const router = Router();

router.get("/:matchId/chat", getChatMessages);

router.post("/:matchId/chat", authenticate, sendChatMessage);
router.post(
  "/:matchId/chat",
  authenticate,
  chatRateLimit,
  sendChatMessage
);
export default router;
