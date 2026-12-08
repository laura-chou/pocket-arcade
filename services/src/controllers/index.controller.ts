import { Request, Response } from "express";

import { responseHandler } from "../common/response";

export const getResponse = (_: Request, response: Response): void => {
  responseHandler.success(response);
};
