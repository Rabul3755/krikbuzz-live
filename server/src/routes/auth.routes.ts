
import { Router } from "express";
import {
  signup,
  login,
  getProfile,
} from "../controllers/auth.controller";
import authenticate from "../middleware/auth.middleware";

const authRouter = Router();

authRouter.post("/signup", signup);
authRouter.post("/login", login);
authRouter.get("/profile", authenticate, getProfile);

export default authRouter;
