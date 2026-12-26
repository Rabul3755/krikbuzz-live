
import { Router } from "express";
import askMatchController from "../controllers/askMatch.controller";

const router = Router();

router.post("/:matchId/ask", askMatchController);

export default router;
