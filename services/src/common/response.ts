import { Response } from "express";

import { HTTP_STATUS, RESPONSE_MESSAGE } from "./constants";

interface ApiResponse<T> {
  status: number
  message: string
  data?: T
}

const sendResponse = <T>(
  res: Response,
  status: number,
  message: string,
  isJson: boolean = true,
  data?: T
): void => {
  if (isJson) {
    const response: ApiResponse<T> = {
        status,
        message,
        ...(data !== undefined && { data })
    };
    res.status(status).json(response);
    return;
  }
  res.status(status).type("text").send(data);
};

export const responseHandler = {
  success<T>(res: Response, data?: T, isJson: boolean = true): void {
    sendResponse(
      res, 
      HTTP_STATUS.OK, 
      RESPONSE_MESSAGE.SUCCESS,
      isJson,
      data
    );
  },

  forbidden(res: Response): void {
    sendResponse(
      res, 
      HTTP_STATUS.FORBIDDEN, 
      RESPONSE_MESSAGE.FORBIDDEN_CORS
    );
  },

  badRequest(res: Response, type: "CONTENT_TYPE" | "JSON_KEY" | "JSON_FORMAT" | "NUMBER_RANGE" | "PLAYER" | "SCORE" | "QUERY" | "SUBMISSION_ID" | "CHARACTER" | "TIME" | "MESSAGE"): void {
    const messageMap = {
      CONTENT_TYPE: RESPONSE_MESSAGE.INVALID_CONTENT_TYPE,
      JSON_KEY: RESPONSE_MESSAGE.INVALID_JSON_KEY,
      JSON_FORMAT: RESPONSE_MESSAGE.INVALID_JSON_FORMAT,
      NUMBER_RANGE: RESPONSE_MESSAGE.INVALID_NUMBER,
      PLAYER: RESPONSE_MESSAGE.INVALID_PLAYER,
      SCORE: RESPONSE_MESSAGE.INVALID_SCORE,
      QUERY: RESPONSE_MESSAGE.INVALID_QUERY,
      SUBMISSION_ID: RESPONSE_MESSAGE.INVALID_SUBMISSION_ID,
      CHARACTER: RESPONSE_MESSAGE.INVALID_CHARACTER,
      TIME: RESPONSE_MESSAGE.INVALID_TIME,
      MESSAGE: RESPONSE_MESSAGE.INVALID_MESSAGE
    };

    sendResponse(
      res, 
      HTTP_STATUS.BAD_REQUEST, 
      messageMap[type]
    );
  },

  notFound(res: Response): void {
    sendResponse(
      res,
      HTTP_STATUS.NOT_FOUND,
      RESPONSE_MESSAGE.NOT_FOUND
    );
  },

  conflict(res: Response, message: string = RESPONSE_MESSAGE.INVALID_TICKET): void {
    sendResponse(
      res,
      HTTP_STATUS.CONFLICT,
      message
    );
  },

  tooManyRequests(res: Response): void {
    sendResponse(
      res,
      HTTP_STATUS.TOO_MANY_REQUESTS,
      RESPONSE_MESSAGE.TOO_MANY_REQUESTS
    );
  },

  serverError(res: Response): void {
    sendResponse(
      res, 
      HTTP_STATUS.SERVER_ERROR, 
      RESPONSE_MESSAGE.SERVER_ERROR
    );
  },

  unavailable(res: Response, retryAfterSeconds?: number): void {
    if (retryAfterSeconds) {
      res.set("Retry-After", String(retryAfterSeconds));
    }
    sendResponse(
      res,
      HTTP_STATUS.SERVER_UNAVAILABLE,
      RESPONSE_MESSAGE.SERVER_UNAVAILABLE
    );
  }
};
