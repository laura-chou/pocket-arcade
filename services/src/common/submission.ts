import { Request } from "express";

import { isValidSubmissionId } from "./score";

export const readSubmissionId = (request: Request): string | undefined | null => {
  const raw = request.get("Idempotency-Key") ?? request.body.submissionId;
  if (raw === undefined) {
    return undefined;
  }
  if (typeof raw !== "string") {
    return null;
  }

  const value = raw.trim();
  return isValidSubmissionId(value) ? value : null;
};

export const isDuplicateKeyError = (error: unknown): boolean => {
  return typeof error === "object"
    && error !== null
    && "code" in error
    && (error as { code?: unknown }).code === 11000;
};
