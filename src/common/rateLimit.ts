import { NextFunction, Request, Response } from "express";

import { JACKPOT } from "./constants";
import { responseHandler } from "./response";
import { isJestTest } from "./utils";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export const rateLimit = (
  max: number = JACKPOT.RATE_LIMIT.MAX,
  windowMs: number = JACKPOT.RATE_LIMIT.WINDOW_MS
) => {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (isJestTest) {
      next();
      return;
    }

    const key = request.ip ?? "unknown";
    const now = Date.now();
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (bucket.count >= max) {
      responseHandler.tooManyRequests(response);
      return;
    }

    bucket.count += 1;
    next();
  };
};
