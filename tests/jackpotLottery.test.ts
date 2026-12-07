import { HTTP_STATUS, JACKPOT, RESPONSE_MESSAGE } from "../src/common/constants";
import { randomInt } from "../src/common/utils";
import * as rescueMoneyController from "../src/controllers/rescueMoney.controller";
import Jackpot from "../src/models/jackpot.model";
import JackpotHistory from "../src/models/jackpotHistory.model";
import JackpotTicket from "../src/models/jackpotTicket.model";

import { createRequest, expectResponse } from "./fixtures/testUtils";

jest.mock("../src/models/jackpot.model", () => ({
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
  updateOne: jest.fn()
}));

jest.mock("../src/models/jackpotTicket.model", () => ({
  create: jest.fn(),
  findOneAndUpdate: jest.fn()
}));

jest.mock("../src/models/jackpotHistory.model", () => ({
  create: jest.fn(),
  find: jest.fn()
}));

jest.mock("../src/controllers/rescueMoney.controller", () => ({
  getTotalPlayers: jest.fn(),
  getPlayers: jest.fn(),
  getTopFive: jest.fn(),
  createPlayer: jest.fn()
}));

jest.mock("../src/common/utils", () => ({
  ...jest.requireActual("../src/common/utils"),
  randomInt: jest.fn()
}));

const ROUTE = {
  TICKET: "/jackpot/ticket",
  DRAW: "/jackpot/draw",
  HISTORY: "/jackpot/history"
} as const;

const TEST_BONUS = 8888880;
const TOTAL_PLAYERS = 10;

const mockTicket = (ticket: object | null = { ticketId: "ticket-1" }): void => {
  (JackpotTicket.findOneAndUpdate as jest.Mock).mockReturnValue({
    lean: jest.fn().mockResolvedValue(ticket)
  });
};

const mockJackpotUpdate = (doc: object | null): void => {
  (Jackpot.findOneAndUpdate as jest.Mock).mockReturnValue({
    lean: jest.fn().mockResolvedValue(doc)
  });
};

const mockCurrentBonus = (bonus: number): void => {
  (Jackpot.findOne as jest.Mock).mockReturnValue({
    lean: jest.fn().mockResolvedValue({ bonus })
  });
};

const mockHistory = (data: object[]): void => {
  (JackpotHistory.find as jest.Mock).mockReturnValue({
    sort: jest.fn().mockReturnValue({
      limit: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(data)
      })
    })
  });
};

describe("Jackpot Lottery API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (rescueMoneyController.getTotalPlayers as jest.Mock).mockResolvedValue(TOTAL_PLAYERS);
    (JackpotHistory.create as jest.Mock).mockResolvedValue({});
    (randomInt as jest.Mock).mockReturnValue(1);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe(`POST ${ROUTE.TICKET}`, () => {
    test("creates a one-time ticket", async() => {
      (JackpotTicket.create as jest.Mock).mockResolvedValue({
        ticketId: "ticket-1",
        expiresAt: new Date("2026-01-01T00:00:00.000Z")
      });

      const response = await createRequest.post(ROUTE.TICKET, {}, HTTP_STATUS.OK);

      expectResponse.success(response, {
        ticketId: "ticket-1",
        expiresAt: "2026-01-01T00:00:00.000Z"
      });
    });
  });

  describe(`POST ${ROUTE.DRAW}`, () => {
    test("returns a win and resets the jackpot", async() => {
      mockTicket();
      mockCurrentBonus(TEST_BONUS);
      mockJackpotUpdate({ bonus: TEST_BONUS });

      const response = await createRequest.post(
        ROUTE.DRAW,
        { ticketId: "ticket-1", number: 1, player: "Alice" },
        HTTP_STATUS.OK
      );

      expectResponse.success(response, {
        win: true,
        number: 1,
        winNumber: 1,
        payout: TEST_BONUS,
        jackpot: JACKPOT.BASE
      });
    });

    test("caps the payout at the jackpot cap", async() => {
      mockTicket();
      mockCurrentBonus(JACKPOT.CAP * 2);
      mockJackpotUpdate({ bonus: JACKPOT.CAP });

      const response = await createRequest.post(
        ROUTE.DRAW,
        { ticketId: "ticket-1", number: 1, player: "Alice" },
        HTTP_STATUS.OK
      );

      expectResponse.success(response, {
        win: true,
        number: 1,
        winNumber: 1,
        payout: JACKPOT.CAP,
        jackpot: JACKPOT.BASE
      });
    });

    test("caps jackpot growth at the jackpot cap", async() => {
      mockTicket();
      mockCurrentBonus(JACKPOT.CAP);
      mockJackpotUpdate({ bonus: JACKPOT.CAP });

      const response = await createRequest.post(
        ROUTE.DRAW,
        { ticketId: "ticket-1", number: 2, player: "Alice" },
        HTTP_STATUS.OK
      );

      expectResponse.success(response, {
        win: false,
        number: 2,
        winNumber: 1,
        payout: 0,
        jackpot: JACKPOT.CAP
      });

      const update = (Jackpot.findOneAndUpdate as jest.Mock).mock.calls[0][1];
      expect(JSON.stringify(update)).toContain("\"$min\"");
    });

    test("returns a loss and grows the jackpot", async() => {
      const nextBonus = TEST_BONUS * TOTAL_PLAYERS;
      mockTicket();
      mockCurrentBonus(TEST_BONUS);
      mockJackpotUpdate({ bonus: nextBonus });

      const response = await createRequest.post(
        ROUTE.DRAW,
        { ticketId: "ticket-1", number: 2, player: "Alice" },
        HTTP_STATUS.OK
      );

      expectResponse.success(response, {
        win: false,
        number: 2,
        winNumber: 1,
        payout: 0,
        jackpot: nextBonus
      });
    });

    test("rejects an invalid or already used ticket", async() => {
      mockTicket(null);

      const response = await createRequest.post(
        ROUTE.DRAW,
        { ticketId: "used-ticket", number: 1, player: "Alice" },
        HTTP_STATUS.CONFLICT
      );

      expect(response.body).toEqual({
        status: HTTP_STATUS.CONFLICT,
        message: RESPONSE_MESSAGE.INVALID_TICKET
      });
    });

    test("rejects an out-of-range number", async() => {
      const response = await createRequest.post(
        ROUTE.DRAW,
        { ticketId: "ticket-1", number: 7, player: "Alice" },
        HTTP_STATUS.BAD_REQUEST
      );

      expectResponse.badRequest(response, RESPONSE_MESSAGE.INVALID_NUMBER);
    });

    test("rejects an invalid player name", async() => {
      const response = await createRequest.post(
        ROUTE.DRAW,
        { ticketId: "ticket-1", number: 1, player: "<script>" },
        HTTP_STATUS.BAD_REQUEST
      );

      expectResponse.badRequest(response, RESPONSE_MESSAGE.INVALID_PLAYER);
    });
  });

  describe(`GET ${ROUTE.HISTORY}`, () => {
    test("returns recent draws", async() => {
      const record = {
        player: "Alice",
        number: 1,
        winNumber: 1,
        win: true,
        payout: TEST_BONUS,
        jackpotBefore: TEST_BONUS,
        jackpotAfter: JACKPOT.BASE,
        date: new Date("2026-01-01T00:00:00.000Z")
      };
      mockHistory([record]);

      const response = await createRequest.get(`${ROUTE.HISTORY}?win=true`, HTTP_STATUS.OK);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]).toMatchObject({
        player: "Alice",
        win: true,
        payout: TEST_BONUS
      });
    });
  });
});
