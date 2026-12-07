import { NextFunction, Request, Response } from "express";

import { JACKPOT } from "./constants";
import { responseHandler } from "./response";
import { isJestTest } from "./utils";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const CLEANUP_INTERVAL_MS = 60_000;

// Railway's public edge overwrites X-Real-IP; private-network callers can spoof it.
export const getRateLimitKey = (request: Request): string => {
  const header = request.headers["x-real-ip"];
  const realIp = Array.isArray(header) ? header[0] : header;
  return realIp?.trim() || request.ip || "unknown";
};

export const cleanupExpiredBuckets = (now: number = Date.now()): void => {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
};

if (!isJestTest) {
  setInterval(cleanupExpiredBuckets, CLEANUP_INTERVAL_MS).unref();
}

export const rateLimit = (
  max: number = JACKPOT.RATE_LIMIT.MAX,
  windowMs: number = JACKPOT.RATE_LIMIT.WINDOW_MS
) => {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (isJestTest) {
      next();
      return;
    }

    const key = getRateLimitKey(request);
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
