
import { Router } from "express";
import {
  getChatMessages,
  sendChatMessage,
} from "../controllers/chat.controller";
import  authenticate  from "../middleware/auth.middleware";

const router = Router();

router.get("/:matchId/chat", getChatMessages);

router.post("/:matchId/chat", authenticate, sendChatMessage);

export default router;
