import "dotenv/config";
import cors, { CorsOptions } from "cors";
import express, { json, urlencoded, Express, Request, Response, NextFunction } from "express";
import morgan, { token } from "morgan";

import { maintenanceGate } from "../src/common/maintenance";
import { isJestTest, isNullOrEmpty } from "../src/common/utils";
import { connectDB } from "../src/core/db";
import { LogLevel, setLog } from "../src/core/logger";
import protectedRoutes from "../src/routes/protected.routes";

import { responseHandler } from "./common/response";

const app: Express = express();
app.disable("x-powered-by");
const whiteList: string[] = process.env.WHITELIST?.split(",") || [];
const loggedOrigins = new Set<string>();

token("apiPath", (req: Request) => `${req.method} ${req.originalUrl}`);
app.use(morgan(":apiPath", {
  immediate: true,
  stream: {
    write: (message: string) => {
      setLog(LogLevel.HTTP, message.trim());
    }
  }
}));

app.use(json());
app.use(urlencoded({ extended: true }));

const corsOptions: CorsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    if (isJestTest || !origin || isNullOrEmpty(origin)) {
      callback(null, true);
      return;
    }

    let hostName: string;
    try {
      hostName = new URL(origin).hostname;
    } catch {
      callback(null, false);
      return;
    }

    if (!loggedOrigins.has(hostName)) {
      setLog(LogLevel.INFO, `origin: ${origin}`);
      loggedOrigins.add(hostName);
    }

    callback(null, whiteList.includes(hostName));
  },
  credentials: true,
  allowedHeaders: ["Content-Type", "Idempotency-Key"]
};

app.use(cors(corsOptions));

app.use(maintenanceGate);

protectedRoutes.forEach(route => {
  app.use(route.prefix, route.router);
});

app.use((_request: Request, response: Response) => {
  responseHandler.notFound(response);
});

app.use((error: Error, _request: Request, response: Response, _next: NextFunction) => {
  if (error instanceof SyntaxError && "body" in error) {
    setLog(LogLevel.ERROR, error.message);
    responseHandler.badRequest(response, "JSON_FORMAT");
    return;
  }
  if (!isNullOrEmpty(error?.message)) {
    setLog(LogLevel.ERROR, error.message);
    responseHandler.forbidden(response);
  } else {
    setLog(LogLevel.ERROR, `Unhandled error:\n ${error}`);
    responseHandler.serverError(response);
  }
});

if (!isJestTest) {
  connectDB();

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`http://localhost:${port}`);
  });
}

export default app;