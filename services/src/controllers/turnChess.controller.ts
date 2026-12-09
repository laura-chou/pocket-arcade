import { Request, Response } from "express";
import { PipelineStage } from "mongoose";

import { RESPONSE_MESSAGE, SCORE, TURN_CHESS } from "../common/constants";
import { responseHandler } from "../common/response";
import { isValidPlayerName, normalizePlayerName } from "../common/score";
import { isDuplicateKeyError, readSubmissionId } from "../common/submission";
import { getNowDate, setFunctionName, isNullOrEmpty } from "../common/utils";
import { LogLevel, LogMessage, setLog } from "../core/logger";
import TurnChess from "../models/turnChess.model";

import * as baseController from "./base.controller";

export interface IPlayerData {
  character: number;
  player: string;
  score: number;
  message: string;
}

export interface IPlayerFormattedData {
  rank: number;
  spentTime: string;
  players: IPlayerData[];
}

export interface IPaginatedLeaderboard {
  items: IPlayerFormattedData[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface LeaderboardQuery {
  page: number;
  limit: number;
  q: string;
  skip: number;
}

interface LeaderboardBucket {
  items?: IPlayerFormattedData[];
  total?: { count: number }[];
}

const TOP_PLAYER_LIMIT = 5;

const escapeRegex = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// "mm:ss" keeps zero padding, but "100:00" would sort before "99:00" as plain text.
const timeSecondsExpression = {
  $let: {
    vars: { parts: { $split: [{ $ifNull: ["$_id.spentTime", "00:00"] }, ":"] } },
    in: {
      $add: [
        {
          $multiply: [{
            $convert: {
              input: { $arrayElemAt: ["$$parts", 0] },
              to: "int",
              onError: 0,
              onNull: 0
            }
          }, 60]
        },
        {
          $convert: {
            input: { $arrayElemAt: ["$$parts", 1] },
            to: "int",
            onError: 0,
            onNull: 0
          }
        }
      ]
    }
  }
};

// 榜單照完成時間由少到多排，同秒數時分數高的在前。
// $documentNumber 只吃單一排序鍵，所以把兩個條件壓成一個數字：
// 秒數 * 100 + (分數上限 - 分數)，秒數最多 5999、分數差最多 16。
const rankKeyExpression = {
  $add: [
    { $multiply: ["$timeSeconds", 100] },
    { $subtract: [TURN_CHESS.SCORE_MAX, "$_id.score"] }
  ]
};

const groupedStages = (): PipelineStage[] => {
  return [
    {
      $match: {
        player: { $type: "string", $ne: "" },
        score: { $gte: TURN_CHESS.SCORE_MIN }
      }
    },
    {
      $group: {
        _id: { score: "$score", spentTime: "$spentTime" },
        players: {
          $addToSet: {
            character: "$character",
            player: "$player",
            score: "$score",
            message: { $ifNull: ["$message", ""] }
          }
        }
      }
    },
    { $addFields: { timeSeconds: timeSecondsExpression } }
  ];
};

// 排名必須在搜尋之前算好，否則搜尋結果會從第 1 名重新編號
const rankStages = (): PipelineStage[] => {
  return [
    { $addFields: { rankKey: rankKeyExpression } },
    {
      $setWindowFields: {
        sortBy: { rankKey: 1 },
        output: { rank: { $documentNumber: {} } }
      }
    }
  ];
};

const searchStages = (q: string): PipelineStage[] => {
  if (!q) {
    return [];
  }

  const pattern = escapeRegex(q);

  return [
    { $match: { "players.player": { $regex: pattern, $options: "i" } } },
    {
      $addFields: {
        players: {
          $filter: {
            input: "$players",
            as: "player",
            cond: {
              $regexMatch: { input: "$$player.player", regex: pattern, options: "i" }
            }
          }
        }
      }
    }
  ];
};

const projectStage: PipelineStage.FacetPipelineStage = {
  $project: {
    _id: 0,
    rank: 1,
    spentTime: "$_id.spentTime",
    players: 1
  }
};

const pageItemStages = (skip: number, limit: number): PipelineStage.FacetPipelineStage[] => {
  return [
    { $skip: skip },
    { $limit: limit },
    projectStage
  ];
};

const paginatedPipeline = (query: LeaderboardQuery): PipelineStage[] => {
  return [
    ...groupedStages(),
    ...rankStages(),
    ...searchStages(query.q),
    {
      $facet: {
        items: pageItemStages(query.skip, query.limit),
        total: [{ $count: "count" }]
      }
    }
  ];
};

const topPipeline = (limit: number): PipelineStage[] => {
  return [
    ...groupedStages(),
    ...rankStages(),
    { $limit: limit },
    projectStage as PipelineStage
  ];
};

const getLeaderboardPage = async(query: LeaderboardQuery): Promise<IPaginatedLeaderboard> => {
  const result = await TurnChess.aggregate<LeaderboardBucket>(paginatedPipeline(query));
  const bucket = result[0] ?? {};
  const total = bucket.total?.[0]?.count ?? 0;

  return {
    items: bucket.items ?? [],
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit))
  };
};

const getLeaderboardTop = async(limit: number): Promise<IPlayerFormattedData[]> => {
  return TurnChess.aggregate<IPlayerFormattedData>(topPipeline(limit));
};

const isPlayerInList = (data: IPlayerFormattedData[], player: string): boolean => {
  return data.some(item => item.players.some(playerInfo => playerInfo.player === player));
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

const parseLeaderboardQuery = (request: Request, response: Response): LeaderboardQuery | null => {
  const page = parsePositiveInteger(request.query.page, 1);
  const limit = parsePositiveInteger(request.query.limit, SCORE.DEFAULT_PAGE_SIZE);
  const rawQuery = request.query.q;

  if (
    page === null
    || limit === null
    || limit > SCORE.MAX_PAGE_SIZE
    || (rawQuery !== undefined && typeof rawQuery !== "string")
  ) {
    setLog(LogLevel.ERROR, RESPONSE_MESSAGE.INVALID_QUERY, "parseLeaderboardQuery");
    responseHandler.badRequest(response, "QUERY");
    return null;
  }

  const q = (rawQuery ?? "").trim();
  if (q.length > SCORE.PLAYER_MAX_LENGTH) {
    setLog(LogLevel.ERROR, RESPONSE_MESSAGE.INVALID_QUERY, "parseLeaderboardQuery");
    responseHandler.badRequest(response, "QUERY");
    return null;
  }

  return {
    page,
    limit,
    q,
    skip: (page - 1) * limit
  };
};

export const getPlayers = setFunctionName(
  async(request: Request, response: Response): Promise<void> => {
    try {
      const query = parseLeaderboardQuery(request, response);
      if (query === null) {
        return;
      }

      const data = await getLeaderboardPage(query);
      setLog(LogLevel.INFO, LogMessage.SUCCESS, getPlayers.name);

      responseHandler.success(response, data);
    } catch (error) {
      baseController.errorHandler(response, error, getPlayers.name);
    }
  },
  "getPlayers"
);

export const getTopFive = setFunctionName(
  async(_request: Request, response: Response): Promise<void> => {
    try {
      const items = await getLeaderboardTop(TOP_PLAYER_LIMIT);
      setLog(LogLevel.INFO, LogMessage.SUCCESS, getTopFive.name);

      responseHandler.success(response, items);
    } catch (error) {
      baseController.errorHandler(response, error, getTopFive.name);
    }
  },
  "getTopFive"
);

const isValidSpentTime = (value: string): boolean => TURN_CHESS.TIME_PATTERN.test(value);

const isWithinRange = (value: number, min: number, max: number): boolean => {
  return value >= min && value <= max;
};

const respondWithTopFive = async(response: Response, player: string): Promise<void> => {
  const items = await getLeaderboardTop(TOP_PLAYER_LIMIT);
  responseHandler.success(response, { topFive: isPlayerInList(items, player) });
};

export const createPlayer = setFunctionName(
  async(request: Request, response: Response): Promise<void> => {
    let submissionId: string | undefined;
    let player = "";

    try {
      if (!baseController.validateContentType(request, response, createPlayer.name)) {
        return;
      }

      const fields = [
        { key: "character", type: "integer" },
        { key: "player", type: "string" },
        { key: "score", type: "integer" },
        { key: "spentTime", type: "string" },
      ];
      if (!isNullOrEmpty(request.body.message)) {
        fields.push({ key: "message", type: "string" });
      }
      if (!baseController.validateBodyFields(request, response, createPlayer.name, fields)) {
        return;
      }

      player = normalizePlayerName(request.body.player as string);
      const character = request.body.character as number;
      const score = request.body.score as number;
      const spentTime = (request.body.spentTime as string).trim();
      const message = isNullOrEmpty(request.body.message)
        ? ""
        : (request.body.message as string).trim();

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

      if (!isWithinRange(character, TURN_CHESS.CHARACTER_MIN, TURN_CHESS.CHARACTER_MAX)) {
        setLog(LogLevel.ERROR, RESPONSE_MESSAGE.INVALID_CHARACTER, createPlayer.name);
        responseHandler.badRequest(response, "CHARACTER");
        return;
      }

      if (!isWithinRange(score, TURN_CHESS.SCORE_MIN, TURN_CHESS.SCORE_MAX)) {
        setLog(LogLevel.ERROR, RESPONSE_MESSAGE.INVALID_SCORE, createPlayer.name);
        responseHandler.badRequest(response, "SCORE");
        return;
      }

      if (!isValidSpentTime(spentTime)) {
        setLog(LogLevel.ERROR, RESPONSE_MESSAGE.INVALID_TIME, createPlayer.name);
        responseHandler.badRequest(response, "TIME");
        return;
      }

      if (message.length > TURN_CHESS.MESSAGE_MAX_LENGTH) {
        setLog(LogLevel.ERROR, RESPONSE_MESSAGE.INVALID_MESSAGE, createPlayer.name);
        responseHandler.badRequest(response, "MESSAGE");
        return;
      }

      if (submissionId) {
        const existing = await TurnChess.findOne({ submissionId });
        if (existing) {
          const isSameSubmission = existing.player === player
            && existing.score === score
            && existing.spentTime === spentTime;

          if (!isSameSubmission) {
            responseHandler.conflict(response, RESPONSE_MESSAGE.IDEMPOTENCY_CONFLICT);
            return;
          }

          await respondWithTopFive(response, player);
          return;
        }
      }

      await TurnChess.create({
        character,
        player,
        score,
        spentTime,
        message,
        date: getNowDate(),
        ...(submissionId ? { submissionId } : {})
      });

      setLog(LogLevel.INFO, LogMessage.SUCCESS, createPlayer.name);

      await respondWithTopFive(response, player);
    } catch (error) {
      if (submissionId && isDuplicateKeyError(error)) {
        await respondWithTopFive(response, player);
        return;
      }
      baseController.errorHandler(response, error, createPlayer.name);
    }
  },
  "createPlayer"
);
