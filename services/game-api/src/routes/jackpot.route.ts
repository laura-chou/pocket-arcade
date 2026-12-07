import { rateLimit } from "../common/rateLimit";
import * as jackpotController from "../controllers/jackpot.controller";

import { createRoute, RouteConfig } from "./route.utils";

export const jackpotRoutes = (): RouteConfig => {
  return createRoute("/jackpot", (router) => {
    router.get("/", jackpotController.getJackPot);
    router.post("/ticket", rateLimit(), jackpotController.createTicket);
    router.post("/draw", rateLimit(), jackpotController.drawLottery);
    router.get("/history", jackpotController.getHistory);
  });
};
