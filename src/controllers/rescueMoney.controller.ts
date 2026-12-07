import { Request, Response } from "express";
import { PipelineStage } from "mongoose";

import { RESPONSE_MESSAGE, SCORE } from "../common/constants";
import { responseHandler } from "../common/response";
import { isValidPlayerName, isValidScore, isValidSubmissionId, normalizePlayerName } from "../common/score";
import { getNowDate, setFunctionName } from "../common/utils";
import { LogLevel, LogMessage, setLog } from "../core/logger";
import RescueMoney from "../models/rescueMoney.model";

import * as baseController from "./base.controller";

export interface IPlayerFormattedData {
  rank: number;
  money: string;
  players: string[];
}

export interface IPaginatedPlayers {
  items: IPlayerFormattedData[];
  top: IPlayerFormattedData[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  totalPlayers: number;
  highestMoney: string;
}

interface LeaderboardQuery {
  page: number;
  limit: number;
  q: string;
  skip: number;
}

interface LeaderboardBucket {
  items?: IPlayerFormattedData[];
  top?: IPlayerFormattedData[];
  total?: { count: number }[];
  totalPlayers?: { count: number }[];
  highest?: { money: string }[];
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const LEADERBOARD_CACHE_TTL_MS = 15_000;
const LEADERBOARD_CACHE_MAX_ENTRIES = 100;
const leaderboardCache = new Map<string, CacheEntry<unknown>>();

const getCached = <T>(key: string): T | undefined => {
  const entry = leaderboardCache.get(key);
  if (!entry) {
    return undefined;
  }
  if (entry.expiresAt <= Date.now()) {
    leaderboardCache.delete(key);
    return undefined;
  }
  return entry.value as T;
};

const setCached = <T>(key: string, value: T): void => {
  if (leaderboardCache.size >= LEADERBOARD_CACHE_MAX_ENTRIES) {
    const oldestKey = leaderboardCache.keys().next().value;
    if (oldestKey !== undefined) {
      leaderboardCache.delete(oldestKey);
    }
  }
  leaderboardCache.set(key, { value, expiresAt: Date.now() + LEADERBOARD_CACHE_TTL_MS });
};

export const clearLeaderboardCache = (): void => {
  leaderboardCache.clear();
};

const escapeRegex = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// $setWindowFields only accepts one sort field, so pack length and value together.
const RANK_LENGTH_WIDTH = 12;
const RANK_LENGTH_PAD = "0".repeat(RANK_LENGTH_WIDTH);

const leaderboardBasePipeline = (): PipelineStage[] => {
  const pipeline: PipelineStage[] = [
    {
      $match: {
        player: { $type: "string", $ne: "" },
        money: { $regex: /^(0|[1-9]\d*)$/ }
      }
    }
  ];

  pipeline.push(
    {
      $group: {
        _id: "$money",
        players: { $addToSet: "$player" }
      }
    },
    { $match: { _id: { $ne: "0" } } },
    {
      $set: {
        rankKey: {
          $let: {
            vars: { lengthText: { $toString: { $strLenCP: "$_id" } } },
            in: {
              $concat: [
                {
                  $substrCP: [
                    { $concat: [RANK_LENGTH_PAD, "$$lengthText"] },
                    { $strLenCP: "$$lengthText" },
                    RANK_LENGTH_WIDTH
                  ]
                },
                "$_id"
              ]
            }
          }
        }
      }
    },
    { $sort: { rankKey: -1 } }
  );

  return pipeline;
};

const leaderboardRankPipeline = (): PipelineStage[] => {
  return [
    {
      $setWindowFields: {
        sortBy: { rankKey: -1 },
        output: { rank: { $documentNumber: {} } }
      }
    },
    {
      $project: {
        _id: 0,
        rank: 1,
        money: "$_id",
        players: 1
      }
    }
  ];
};

const leaderboardPipeline = (limit?: number): PipelineStage[] => {
  const pipeline = [
    ...leaderboardBasePipeline(),
    ...leaderboardRankPipeline()
  ];

  if (limit) {
    pipeline.push({ $limit: limit });
  }

  return pipeline;
};

const paginatedLeaderboardPipeline = (query: LeaderboardQuery): PipelineStage[] => {
  const pipeline: PipelineStage[] = [
    ...leaderboardBasePipeline(),
    ...leaderboardRankPipeline()
  ];

  // Rank before filtering so search results keep their global position.
  if (query.q) {
    pipeline.push({
      $match: {
        players: { $regex: escapeRegex(query.q), $options: "i" }
      }
    });
  }

  pipeline.push({
    $facet: {
      items: [
        { $skip: query.skip + (query.page - 1) * query.limit },
        { $limit: query.limit }
      ],
      top: [{ $limit: 3 }],
      total: [{ $count: "count" }],
      totalPlayers: [
        { $unwind: "$players" },
        { $group: { _id: "$players" } },
        { $count: "count" }
      ],
      highest: [
        { $limit: 1 },
        { $project: { _id: 0, money: 1 } }
      ]
    }
  } as PipelineStage);

  return pipeline;
};

const getLeaderboardData = async(limit?: number): Promise<IPlayerFormattedData[]> => {
  const cacheKey = `top:${limit ?? "all"}`;
  const cached = getCached<IPlayerFormattedData[]>(cacheKey);
  if (cached) {
    return cached;
  }

  try {
    const result = await RescueMoney.aggregate<IPlayerFormattedData>(leaderboardPipeline(limit));
    setCached(cacheKey, result);
    setLog(LogLevel.INFO, LogMessage.SUCCESS, getLeaderboardData.name);
    return result;
  } catch (error) {
    setLog(
      LogLevel.ERROR,
      error instanceof Error ? error.message : "Unknown error",
      getLeaderboardData.name
    );
    throw error;
  }
};

const getPaginatedLeaderboardData = async(query: LeaderboardQuery): Promise<IPaginatedPlayers> => {
  const cacheKey = `page:${query.page}:${query.limit}:${query.skip}:${query.q}`;
  const cached = getCached<IPaginatedPlayers>(cacheKey);
  if (cached) {
    return cached;
  }

  try {
    const result = await RescueMoney.aggregate<LeaderboardBucket>(
      paginatedLeaderboardPipeline(query)
    );
    const bucket = result[0] ?? {};
    const total = bucket.total?.[0]?.count ?? 0;

    setLog(LogLevel.INFO, LogMessage.SUCCESS, getPaginatedLeaderboardData.name);

    const data = {
      items: bucket.items ?? [],
      top: bucket.top ?? [],
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(Math.max(0, total - query.skip) / query.limit)),
      totalPlayers: bucket.totalPlayers?.[0]?.count ?? 0,
      highestMoney: bucket.highest?.[0]?.money ?? "0"
    };
    setCached(cacheKey, data);
    return data;
  } catch (error) {
    setLog(
      LogLevel.ERROR,
      error instanceof Error ? error.message : "Unknown error",
      getPaginatedLeaderboardData.name
    );
    throw error;
  }
};

const isPlayerInList = (data: IPlayerFormattedData[], player: string): boolean => {
  return data.some(item => item.players.includes(player));
};

const parsePositiveInteger = (value: unknown, fallback: number): number | null => {
  if (value === undefined) {
    return fallback;
  }
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

const parseNonNegativeInteger = (value: unknown, fallback: number): number | null => {
  if (value === undefined) {
    return fallback;
  }
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
};

const parseLeaderboardQuery = (request: Request, response: Response): LeaderboardQuery | null => {
  const page = parsePositiveInteger(request.query.page, 1);
  const limit = parsePositiveInteger(request.query.limit, SCORE.DEFAULT_PAGE_SIZE);
  const skip = parseNonNegativeInteger(request.query.skip, 0);
  const rawQuery = request.query.q;

  if (
    page === null
    || limit === null
    || skip === null
    || limit > SCORE.MAX_PAGE_SIZE
    || (rawQuery !== undefined && typeof rawQuery !== "string")
  ) {
    responseHandler.badRequest(response, "QUERY");
    return null;
  }

  const q = (rawQuery ?? "").trim();
  if (q.length > SCORE.PLAYER_MAX_LENGTH) {
    responseHandler.badRequest(response, "QUERY");
    return null;
  }

  return { page, limit, q, skip };
};

const readSubmissionId = (request: Request): string | undefined | null => {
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

const isDuplicateKeyError = (error: unknown): boolean => {
  return typeof error === "object"
    && error !== null
    && "code" in error
    && (error as { code?: unknown }).code === 11000;
};

const respondWithTopFive = async(response: Response, player: string): Promise<void> => {
  try {
    const resultData = await getLeaderboardData(5);
    responseHandler.success(response, { topFive: isPlayerInList(resultData, player) });
  } catch (error) {
    // The score is already saved; a leaderboard lookup failure must not turn it into a failed submit.
    setLog(
      LogLevel.ERROR,
      error instanceof Error ? error.message : LogMessage.ERROR.UNKNOWN,
      "respondWithTopFive"
    );
    responseHandler.success(response, { topFive: false });
  }
};

export const getPlayers = setFunctionName(
  async(request: Request, response: Response): Promise<void> => {
    try {
      const query = parseLeaderboardQuery(request, response);
      if (!query) {
        return;
      }

      const data = await getPaginatedLeaderboardData(query);
      setLog(LogLevel.INFO, LogMessage.SUCCESS, getPlayers.name);
      responseHandler.success(response, data);
    } catch (error) {
      baseController.errorHandler(response, error, getPlayers.name);
    }
  },
  "getPlayers"
);

export const getTopFive = baseController.createGetPlayersHandler({
  name: "getTopFive",
  getPlayersData: () => getLeaderboardData(5),
  getFormattedData: data => data
});

export const getTotalPlayers = setFunctionName(
  async(): Promise<number> => {
    try {
      const result = await RescueMoney.aggregate<{ total: number }>([
        { $match: { player: { $type: "string", $ne: "" } } },
        { $group: { _id: "$player" } },
        { $count: "total" }
      ]);
      setLog(LogLevel.INFO, LogMessage.SUCCESS, getTotalPlayers.name);
      return result[0]?.total ?? 0;
    } catch (error) {
      setLog(
        LogLevel.ERROR,
        error instanceof Error ? error.message : LogMessage.ERROR.UNKNOWN,
        getTotalPlayers.name);
      throw error;
    }
  },
  "getTotalPlayers"
);

export const createPlayer = setFunctionName(
  async(request: Request, response: Response): Promise<void> => {
    let submissionId: string | undefined;

    try {
      if (!baseController.validateContentType(request, response, createPlayer.name)) {
        return;
      }
      const fields = [
        { key: "player", type: "string" },
        { key: "money", type: "string" }
      ];
      if (!baseController.validateBodyFields(request, response, createPlayer.name, fields)) {
        return;
      }

      const player = normalizePlayerName(request.body.player as string);
      const money = (request.body.money as string).trim();
      const parsedSubmissionId = readSubmissionId(request);
      if (parsedSubmissionId === null) {
        setLog(LogLevel.ERROR, RESPONSE_MESSAGE.INVALID_SUBMISSION_ID, createPlayer.name);
        responseHandler.badRequest(response, "SUBMISSION_ID");
        return;
      }
      submissionId = parsedSubmissionId;

      if (!isValidPlayerName(player)) {
        setLog(LogLevel.ERROR, RESPONSE_MESSAGE.INVALID_PLAYER, createPlayer.name);
        responseHandler.badRequest(response, "PLAYER");
        return;
      }

      if (!isValidScore(money)) {
        setLog(LogLevel.ERROR, RESPONSE_MESSAGE.INVALID_SCORE, createPlayer.name);
        responseHandler.badRequest(response, "SCORE");
        return;
      }

      if (submissionId) {
        const existing = await RescueMoney.findOne({ submissionId });
        if (existing) {
          if (existing.player !== player || existing.money !== money) {
            responseHandler.conflict(response, RESPONSE_MESSAGE.IDEMPOTENCY_CONFLICT);
            return;
          }
          await respondWithTopFive(response, player);
          return;
        }
      }

      const data = {
        player,
        money,
        date: getNowDate(),
        ...(submissionId ? { submissionId } : {})
      };

      try {
        await RescueMoney.create(data);
      } catch (error) {
        if (!submissionId || !isDuplicateKeyError(error)) {
          throw error;
        }

        const existing = await RescueMoney.findOne({ submissionId });
        if (existing && (existing.player !== player || existing.money !== money)) {
          responseHandler.conflict(response, RESPONSE_MESSAGE.IDEMPOTENCY_CONFLICT);
          return;
        }
        if (!existing) {
          throw error;
        }
      }

      clearLeaderboardCache();
      setLog(LogLevel.INFO, LogMessage.SUCCESS, createPlayer.name);
      await respondWithTopFive(response, player);
    } catch (error) {
      baseController.errorHandler(response, error, createPlayer.name);
    }
  },
  "createPlayer"
);
