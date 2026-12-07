import { Request, Response } from "express";
import { PipelineStage } from "mongoose";

import { RESPONSE_MESSAGE, SCORE } from "../common/constants";
import { responseHandler } from "../common/response";
import { isValidPlayerName, isValidScore, normalizePlayerName } from "../common/score";
import { getNowDate, setFunctionName } from "../common/utils";
import { LogLevel, LogMessage, setLog } from "../core/logger";
import RescueMoney from "../models/rescueMoney.model";

import * as baseController from "./base.controller";

export interface IPlayerFormattedData {
  rank: number;
  money: string;
  players: string[];
}

const leaderboardPipeline = (limit?: number): PipelineStage[] => {
  const pipeline: PipelineStage[] = [
    {
      $match: {
        player: { $type: "string", $ne: "" },
        money: { $regex: /^(0|[1-9]\d*)$/ }
      }
    },
    {
      $group: {
        _id: "$money",
        players: { $addToSet: "$player" }
      }
    },
    {
      $set: {
        moneyValue: {
          $convert: {
            input: "$_id",
            to: "long",
            onError: null,
            onNull: null
          }
        }
      }
    },
    {
      $match: {
        moneyValue: { $gte: SCORE.MIN, $lte: SCORE.MAX }
      }
    },
    { $sort: { moneyValue: -1 } }
  ];

  if (limit) {
    pipeline.push({ $limit: limit });
  }

  pipeline.push(
    {
      $setWindowFields: {
        sortBy: { moneyValue: -1 },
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
  );

  return pipeline;
};

const getLeaderboardData = async(limit?: number): Promise<IPlayerFormattedData[]> => {
  try {
    const result = await RescueMoney.aggregate<IPlayerFormattedData>(leaderboardPipeline(limit));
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

const isPlayerInList = (data: IPlayerFormattedData[], player: string): boolean => {
  return data.some(item => item.players.includes(player));
};

export const getPlayers = baseController.createGetPlayersHandler({
  name: "getPlayers",
  getPlayersData: () => getLeaderboardData(),
  getFormattedData: data => data
});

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

      const data = {
        player,
        money,
        date: getNowDate()
      };

      await RescueMoney.create(data);

      setLog(LogLevel.INFO, LogMessage.SUCCESS, createPlayer.name);

      const resultData = await getLeaderboardData(5);
      responseHandler.success(response, { topFive: isPlayerInList(resultData, data.player) });
    } catch (error) {
      baseController.errorHandler(response, error, createPlayer.name);
    }
  },
  "createPlayer"
);