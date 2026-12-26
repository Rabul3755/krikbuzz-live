
import type { Request, Response, NextFunction } from "express";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 10_000;
const MAX_MESSAGES = 5;

const userMessageLimits = new Map<string, RateLimitEntry>();

const chatRateLimit = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const userId = req.auth?.userId;

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
    });
    return;
  }

  const now = Date.now();
  const entry = userMessageLimits.get(userId);

  if (!entry || now >= entry.resetAt) {
    userMessageLimits.set(userId, {
      count: 1,
      resetAt: now + WINDOW_MS,
    });

    next();
    return;
  }

  if (entry.count >= MAX_MESSAGES) {
    const retryAfterSeconds = Math.ceil(
      (entry.resetAt - now) / 1000
    );

    res.setHeader("Retry-After", retryAfterSeconds);

    res.status(429).json({
      success: false,
      message: "Too many chat messages. Please wait before sending again.",
      retryAfterSeconds,
    });

    return;
  }

  entry.count += 1;
  next();
};

export default chatRateLimit;
