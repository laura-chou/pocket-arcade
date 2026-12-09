import { NextFunction, Request, Response } from "express";

import { responseHandler } from "./response";
import { convertToBool } from "./utils";

export const MAINTENANCE_RETRY_AFTER_SECONDS = 60;

export const isMaintenanceMode = (): boolean => convertToBool(process.env.MAINTENANCE);

export const maintenanceGate = (_request: Request, response: Response, next: NextFunction): void => {
  if (!isMaintenanceMode()) {
    next();
    return;
  }
  responseHandler.unavailable(response, MAINTENANCE_RETRY_AFTER_SECONDS);
};
