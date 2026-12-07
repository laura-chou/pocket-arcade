import { randomUUID } from "node:crypto";

import { Request, Response } from "express";

import { JACKPOT } from "../common/constants";
import { responseHandler } from "../common/response";
import { isValidPlayerName, normalizePlayerName } from "../common/score";
import { getNowDate, randomInt, setFunctionName } from "../common/utils";
import { LogLevel, LogMessage, setLog } from "../core/logger";
import Jackpot from "../models/jackpot.model";
import JackpotHistory from "../models/jackpotHistory.model";
import JackpotTicket from "../models/jackpotTicket.model";

import * as baseController from "./base.controller";
import * as rescueMoneyController from "./rescueMoney.controller";

const getBonus = setFunctionName(
  async(): Promise<string> => {
    try {
      const result = await Jackpot.findOne({}, "-_id -date").lean();
      if (!result) {
        const created = await Jackpot.create({
          bonus: String(JACKPOT.BASE),
          date: getNowDate()
        });
        setLog(LogLevel.INFO, LogMessage.SUCCESS, getBonus.name);
        return String(created.bonus);
      }
      setLog(LogLevel.INFO, LogMessage.SUCCESS, getBonus.name);
      return String(result.bonus);
    } catch (error) {
      setLog(
        LogLevel.ERROR,
        error instanceof Error ? error.message : LogMessage.ERROR.UNKNOWN,
        getBonus.name);
      throw error;
    }
  },
  "getBonus"
);

const growJackpot = async(totalPlayers: number, now: Date): Promise<string> => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const current = await Jackpot.findOne({}).lean();
    if (!current) {
      throw new Error("No jackpot data found");
    }

    const next = (BigInt(String(current.bonus)) * BigInt(totalPlayers)).toString();
    const updated = await Jackpot.findOneAndUpdate(
      { _id: current._id, bonus: current.bonus },
      { $set: { bonus: next, date: now } },
      { new: true }
    ).lean();

    if (updated) {
      return String(updated.bonus);
    }
  }

  throw new Error("Jackpot update conflict");
};

export const getJackPot = setFunctionName(
  async(_: Request, response: Response): Promise<void> => {
    try {
      const data = await getBonus();
      setLog(LogLevel.INFO, LogMessage.SUCCESS, getJackPot.name);
      responseHandler.success(response, data, false);
    } catch (error) {
      baseController.errorHandler(response, error, getJackPot.name);
    }
  },
  "getJackPot"
);

export const createTicket = setFunctionName(
  async(request: Request, response: Response): Promise<void> => {
    try {
      if (!baseController.validateContentType(request, response, createTicket.name)) {
        return;
      }

      const now = getNowDate();
      const ticket = await JackpotTicket.create({
        ticketId: randomUUID(),
        used: false,
        createdAt: now,
        expiresAt: new Date(now.getTime() + JACKPOT.TICKET_TTL_MS)
      });

      setLog(LogLevel.INFO, LogMessage.SUCCESS, createTicket.name);
      responseHandler.success(response, {
        ticketId: ticket.ticketId,
        expiresAt: ticket.expiresAt
      });
    } catch (error) {
      baseController.errorHandler(response, error, createTicket.name);
    }
  },
  "createTicket"
);

export const drawLottery = setFunctionName(
  async(request: Request, response: Response): Promise<void> => {
    try {
      if (!baseController.validateContentType(request, response, drawLottery.name)) {
        return;
      }
      const fields = [
        { key: "ticketId", type: "string" },
        { key: "number", type: "integer" },
        { key: "player", type: "string" }
      ];
      if (!baseController.validateBodyFields(request, response, drawLottery.name, fields)) {
        return;
      }

      const number = Number(request.body.number);
      if (number < 1 || number > JACKPOT.ODDS) {
        responseHandler.badRequest(response, "NUMBER_RANGE");
        return;
      }

      const player = normalizePlayerName(request.body.player as string);
      if (!isValidPlayerName(player)) {
        responseHandler.badRequest(response, "PLAYER");
        return;
      }

      const now = getNowDate();
      const ticket = await JackpotTicket.findOneAndUpdate(
        {
          ticketId: request.body.ticketId,
          used: false,
          expiresAt: { $gt: now }
        },
        {
          $set: { used: true, usedAt: now }
        },
        { new: false }
      ).lean();

      if (!ticket) {
        responseHandler.conflict(response);
        return;
      }

      const winNumber = randomInt(1, JACKPOT.ODDS);
      const win = number === winNumber;
      const totalPlayers = Math.max(1, await rescueMoneyController.getTotalPlayers());
      const jackpotBefore = await getBonus();

      let payout = "0";
      let jackpotAfter = jackpotBefore;

      if (win) {
        const previous = await Jackpot.findOneAndUpdate(
          {},
          [{ $set: { bonus: String(JACKPOT.BASE), date: now } }],
          { new: false }
        ).lean();
        if (!previous) {
          throw new Error("No jackpot data found");
        }
        payout = String(previous.bonus);
        jackpotAfter = String(JACKPOT.BASE);
      } else {
        jackpotAfter = await growJackpot(totalPlayers, now);
      }

      try {
        await JackpotHistory.create({
          player,
          ticketId: ticket.ticketId,
          number,
          winNumber,
          win,
          payout,
          jackpotBefore,
          jackpotAfter,
          date: now
        });
      } catch (historyError) {
        // History is secondary; a write failure must not invalidate a consumed ticket.
        setLog(
          LogLevel.ERROR,
          historyError instanceof Error ? historyError.message : LogMessage.ERROR.UNKNOWN,
          drawLottery.name
        );
      }

      setLog(LogLevel.INFO, LogMessage.SUCCESS, drawLottery.name);
      responseHandler.success(response, {
        win,
        number,
        winNumber,
        payout,
        jackpot: jackpotAfter
      });
    } catch (error) {
      baseController.errorHandler(response, error, drawLottery.name);
    }
  },
  "drawLottery"
);

export const getHistory = setFunctionName(
  async(request: Request, response: Response): Promise<void> => {
    try {
      const rawLimit = Number.parseInt(String(request.query.limit ?? "20"), 10);
      const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 50) : 20;
      const filter = request.query.win === "true" ? { win: true } : {};

      const records = await JackpotHistory.find(filter, "-_id -ticketId")
        .sort({ date: -1 })
        .limit(limit)
        .lean();

      setLog(LogLevel.INFO, LogMessage.SUCCESS, getHistory.name);
      responseHandler.success(response, records.map((record) => ({
        ...record,
        payout: String(record.payout),
        jackpotBefore: String(record.jackpotBefore),
        jackpotAfter: String(record.jackpotAfter)
      })));
    } catch (error) {
      baseController.errorHandler(response, error, getHistory.name);
    }
  },
  "getHistory"
);
