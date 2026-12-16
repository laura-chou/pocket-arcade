import request from "supertest";

import app from "../src/app";
import { HTTP_STATUS, RESPONSE_MESSAGE, SCORE } from "../src/common/constants";
import * as rescueMoneyController from "../src/controllers/rescueMoney.controller";
import RescueMoney from "../src/models/rescueMoney.model";

import {
  MOCK_FORMATTED_DATA,
  MOCK_FORMATTED_TOP5,
  MOCK_NEW_EXTRA_PLAYER,
  MOCK_NEW_TOP_PLAYER,
  MOCK_PAGINATED_BUCKET,
  MOCK_PAGINATED_DATA,
  ROUTE
} from "./fixtures/rescueMoneyTestConfig";
import { describeServerErrorTests, describeValidationErrorTests } from "./fixtures/testStructures";
import { createRequest, expectResponse } from "./fixtures/testUtils";

jest.mock("../src/models/rescueMoney.model", () => ({
  aggregate: jest.fn(),
  create: jest.fn(),
  findOne: jest.fn()
}));

const mockRescueMoneyCreate = (data: object = MOCK_NEW_TOP_PLAYER): void => {
  (RescueMoney.create as jest.Mock).mockResolvedValue(data);
};

const mockRescueMoneyAggregateSuccess = (data: object[] = MOCK_FORMATTED_DATA): void => {
  (RescueMoney.aggregate as jest.Mock).mockResolvedValue(data);
};

const mockPaginatedAggregate = (data: object[] = MOCK_PAGINATED_BUCKET): void => {
  (RescueMoney.aggregate as jest.Mock).mockResolvedValue(data);
};

const mockRescueMoneyAggregateError = (): void => {
  (RescueMoney.aggregate as jest.Mock).mockRejectedValue(new Error("DB error"));
};

const expectedPaginated = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  ...MOCK_PAGINATED_DATA,
  ...overrides
});

const getJson = (path: string): request.Test => {
  return request(app)
    .get(path)
    .expect("Content-Type", /json/)
    .expect(HTTP_STATUS.OK);
};

describe("Rescue Money API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    rescueMoneyController.clearLeaderboardCache();
    (RescueMoney.findOne as jest.Mock).mockResolvedValue(null);
  });

  describe(`GET ${ROUTE.BASE}`, () => {
    describe("Success Cases", () => {
      test("should return a paginated leaderboard", async() => {
        mockPaginatedAggregate();

        const response = await getJson(`${ROUTE.BASE}?page=1&limit=5`);
        expectResponse.success(response, expectedPaginated());
      });

      test("should use default page and limit", async() => {
        mockPaginatedAggregate();

        const response = await getJson(ROUTE.BASE);
        expectResponse.success(response, expectedPaginated({
          limit: SCORE.DEFAULT_PAGE_SIZE,
          totalPages: Math.ceil(MOCK_PAGINATED_DATA.total / SCORE.DEFAULT_PAGE_SIZE)
        }));
      });

      test("reuses cached paginated leaderboard data", async() => {
        mockPaginatedAggregate();

        await getJson(ROUTE.BASE);
        await getJson(ROUTE.BASE);

        expect(RescueMoney.aggregate).toHaveBeenCalledTimes(1);
      });

      test("should apply search and page/limit to the aggregation", async() => {
        mockPaginatedAggregate();

        await getJson(`${ROUTE.BASE}?page=2&limit=5&q=test`);

        const pipeline = (RescueMoney.aggregate as jest.Mock).mock.calls[0][0];
        expect(pipeline).toContainEqual({
          $match: {
            players: { $regex: "test", $options: "i" }
          }
        });

        const rankIndex = pipeline.findIndex(
          (stage: { $setWindowFields?: unknown }) => stage.$setWindowFields
        );
        const searchIndex = pipeline.findIndex(
          (stage: { $match?: { players?: unknown } }) => stage.$match?.players
        );
        expect(rankIndex).toBeGreaterThanOrEqual(0);
        expect(searchIndex).toBeGreaterThan(rankIndex);

        const facet = pipeline.find((stage: { $facet?: unknown }) => stage.$facet);
        expect(facet.$facet.items).toEqual([
          { $skip: 5 },
          { $limit: 5 }
        ]);
        expect(facet.$facet.top).toEqual([{ $limit: 3 }]);
      });

      test("should apply skip before the page offset", async() => {
        mockPaginatedAggregate();

        await getJson(`${ROUTE.BASE}?page=2&limit=5&skip=3`);

        const pipeline = (RescueMoney.aggregate as jest.Mock).mock.calls[0][0];
        const facet = pipeline.find((stage: { $facet?: unknown }) => stage.$facet);
        expect(facet.$facet.items).toEqual([
          { $skip: 8 },
          { $limit: 5 }
        ]);
      });

      test("should compute total pages after skip", async() => {
        mockPaginatedAggregate();

        const response = await getJson(`${ROUTE.BASE}?limit=5&skip=5`);
        expectResponse.success(response, expectedPaginated({ totalPages: 1 }));
      });

      test("should escape regex characters in search", async() => {
        mockPaginatedAggregate();

        await getJson(`${ROUTE.BASE}?q=a%2Bb`);

        const pipeline = (RescueMoney.aggregate as jest.Mock).mock.calls[0][0];
        expect(pipeline).toContainEqual({
          $match: {
            players: { $regex: "a\\+b", $options: "i" }
          }
        });
      });

      test("should return empty pagination metadata when no records exist", async() => {
        mockPaginatedAggregate([]);

        const response = await getJson(ROUTE.BASE);
        expectResponse.success(response, expectedPaginated({
          items: [],
          top: [],
          total: 0,
          totalPages: 1,
          totalPlayers: 0,
          highestMoney: "0",
          limit: SCORE.DEFAULT_PAGE_SIZE
        }));
      });

      test("should rank arbitrary-length scores as strings", async() => {
        mockPaginatedAggregate();

        await getJson(ROUTE.BASE);

        const pipeline = (RescueMoney.aggregate as jest.Mock).mock.calls[0][0];
        expect(pipeline).toContainEqual({ $match: { _id: { $ne: "0" } } });
        expect(pipeline).toContainEqual(expect.objectContaining({
          $set: expect.objectContaining({ rankKey: expect.anything() })
        }));
        expect(pipeline).toContainEqual({ $sort: { rankKey: -1 } });
        expect(pipeline).toContainEqual({
          $setWindowFields: {
            sortBy: { rankKey: -1 },
            output: { rank: { $documentNumber: {} } }
          }
        });
      });
    });

    describe("Query Validation Cases", () => {
      test.each([
        ["page=0"],
        ["page=abc"],
        ["limit=0"],
        [`limit=${SCORE.MAX_PAGE_SIZE + 1}`],
        ["skip=-1"],
        ["skip=abc"],
        [`q=${"a".repeat(SCORE.PLAYER_MAX_LENGTH + 1)}`]
      ])("rejects %s", async(query) => {
        const response = await request(app)
          .get(`${ROUTE.BASE}?${query}`)
          .expect(HTTP_STATUS.BAD_REQUEST);

        expect(response.body).toEqual({
          status: HTTP_STATUS.BAD_REQUEST,
          message: RESPONSE_MESSAGE.INVALID_QUERY
        });
      });
    });

    describeServerErrorTests(
      {
        route: ROUTE.BASE,
        requestFn: createRequest.get,
        dbErrorCases: [
          {
            name: "RescueMoney.aggregate",
            mockFn: RescueMoney.aggregate as jest.Mock,
            setupMocks: mockRescueMoneyAggregateError,
          },
        ],
      },
      expectResponse
    );
  });

  describe(`GET ${ROUTE.TOP5}`, () => {
    describe("Success Cases", () => {
      test("should return formatted data when records exist", async() => {
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);

        const response = await createRequest.get(ROUTE.TOP5, HTTP_STATUS.OK);
        expectResponse.success(response, MOCK_FORMATTED_TOP5);
      });

      test("should return empty array when no records found", async() => {
        mockRescueMoneyAggregateSuccess([]);

        const response = await createRequest.get(ROUTE.TOP5, HTTP_STATUS.OK);
        expectResponse.success(response, []);
      });

      test("reuses cached top5 data", async() => {
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);

        await createRequest.get(ROUTE.TOP5, HTTP_STATUS.OK);
        await createRequest.get(ROUTE.TOP5, HTTP_STATUS.OK);

        expect(RescueMoney.aggregate).toHaveBeenCalledTimes(1);
      });
    });

    describeServerErrorTests(
      {
        route: ROUTE.TOP5,
        requestFn: createRequest.get,
        dbErrorCases: [
          {
            name: "RescueMoney.aggregate",
            mockFn: RescueMoney.aggregate as jest.Mock,
            setupMocks: mockRescueMoneyAggregateError,
          },
        ],
      },
      expectResponse
    );
  });

  describe(`POST ${ROUTE.CREATE}`, () => {
    describeValidationErrorTests(
      {
        route: ROUTE.CREATE,
        validBody: MOCK_NEW_TOP_PLAYER,
        requestFn: createRequest.post
      },
      expectResponse
    );

    describe("Score Validation Cases", () => {
      test.each([
        ["invalid player characters", { player: "hero\nhero", money: "1000" }, RESPONSE_MESSAGE.INVALID_PLAYER],
        ["player too long", { player: "a".repeat(SCORE.PLAYER_MAX_LENGTH + 1), money: "1000" }, RESPONSE_MESSAGE.INVALID_PLAYER],
        ["score is zero", { player: "Alice", money: "0" }, RESPONSE_MESSAGE.INVALID_SCORE],
        ["score is negative", { player: "Alice", money: "-1" }, RESPONSE_MESSAGE.INVALID_SCORE],
        ["score is decimal", { player: "Alice", money: "1.5" }, RESPONSE_MESSAGE.INVALID_SCORE],
        ["score has leading zeros", { player: "Alice", money: "00100" }, RESPONSE_MESSAGE.INVALID_SCORE],
        ["score has invalid format", { player: "Alice", money: "1e3" }, RESPONSE_MESSAGE.INVALID_SCORE]
      ])("rejects %s", async(_, body, message) => {
        const response = await createRequest.post(ROUTE.CREATE, body, HTTP_STATUS.BAD_REQUEST);
        expectResponse.badRequest(response, message);
      });

      test("trims player name and score before saving", async() => {
        mockRescueMoneyCreate();
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);

        const response = await createRequest.post(
          ROUTE.CREATE,
          { player: "  newPlayer  ", money: " 3500 " },
          HTTP_STATUS.OK
        );

        expect(RescueMoney.create).toHaveBeenCalledWith(expect.objectContaining({
          player: "newPlayer",
          money: "3500"
        }));
        expectResponse.success(response, { topFive: true });
      });
    });

    describe("Success Cases", () => {
      test("creates a new player and returns success with topFive = true", async() => {
        mockRescueMoneyCreate();
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);

        const response = await createRequest.post(ROUTE.CREATE, MOCK_NEW_TOP_PLAYER, HTTP_STATUS.OK);
        expectResponse.success(response, { topFive: true });
      });

      test("creates a new player and returns success with topFive = false", async() => {
        mockRescueMoneyCreate(MOCK_NEW_EXTRA_PLAYER);
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);

        const response = await createRequest.post(ROUTE.CREATE, MOCK_NEW_EXTRA_PLAYER, HTTP_STATUS.OK);
        expectResponse.success(response, { topFive: false });
      });

      test("returns success with topFive false when the leaderboard lookup fails", async() => {
        mockRescueMoneyCreate();
        mockRescueMoneyAggregateError();

        const response = await createRequest.post(ROUTE.CREATE, MOCK_NEW_TOP_PLAYER, HTTP_STATUS.OK);
        expectResponse.success(response, { topFive: false });
      });

      test("clears cached leaderboard data after creating a score", async() => {
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);
        await createRequest.get(ROUTE.TOP5, HTTP_STATUS.OK);

        mockRescueMoneyCreate();
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);
        await createRequest.post(ROUTE.CREATE, MOCK_NEW_TOP_PLAYER, HTTP_STATUS.OK);

        expect(RescueMoney.aggregate).toHaveBeenCalledTimes(2);
      });

      test("stores a valid submissionId from the request body", async() => {
        mockRescueMoneyCreate();
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);

        const response = await createRequest.post(
          ROUTE.CREATE,
          { ...MOCK_NEW_TOP_PLAYER, submissionId: "submission-123" },
          HTTP_STATUS.OK
        );

        expect(RescueMoney.create).toHaveBeenCalledWith(expect.objectContaining({
          submissionId: "submission-123"
        }));
        expectResponse.success(response, { topFive: true });
      });

      test("accepts the Idempotency-Key header", async() => {
        mockRescueMoneyCreate();
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);

        const response = await request(app)
          .post(ROUTE.CREATE)
          .set("Content-Type", "application/json")
          .set("Idempotency-Key", "header-key-123")
          .send(MOCK_NEW_TOP_PLAYER)
          .expect(HTTP_STATUS.OK);

        expect(RescueMoney.create).toHaveBeenCalledWith(expect.objectContaining({
          submissionId: "header-key-123"
        }));
        expectResponse.success(response, { topFive: true });
      });
    });

    describe("Idempotency Cases", () => {
      test("returns the existing result without creating a duplicate", async() => {
        (RescueMoney.findOne as jest.Mock).mockResolvedValue({
          player: MOCK_NEW_TOP_PLAYER.player,
          money: MOCK_NEW_TOP_PLAYER.money
        });
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);

        const response = await request(app)
          .post(ROUTE.CREATE)
          .set("Content-Type", "application/json")
          .set("Idempotency-Key", "duplicate-key-123")
          .send(MOCK_NEW_TOP_PLAYER)
          .expect(HTTP_STATUS.OK);

        expect(RescueMoney.create).not.toHaveBeenCalled();
        expectResponse.success(response, { topFive: true });
      });

      test("returns 409 when a key is reused with different data", async() => {
        (RescueMoney.findOne as jest.Mock).mockResolvedValue({
          player: "someoneElse",
          money: MOCK_NEW_TOP_PLAYER.money
        });

        const response = await request(app)
          .post(ROUTE.CREATE)
          .set("Content-Type", "application/json")
          .set("Idempotency-Key", "conflict-key-123")
          .send(MOCK_NEW_TOP_PLAYER)
          .expect(HTTP_STATUS.CONFLICT);

        expect(RescueMoney.create).not.toHaveBeenCalled();
        expect(response.body).toEqual({
          status: HTTP_STATUS.CONFLICT,
          message: RESPONSE_MESSAGE.IDEMPOTENCY_CONFLICT
        });
      });

      test("handles a duplicate-key race by returning the existing result", async() => {
        (RescueMoney.findOne as jest.Mock)
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({
            player: MOCK_NEW_TOP_PLAYER.player,
            money: MOCK_NEW_TOP_PLAYER.money
          });
        (RescueMoney.create as jest.Mock).mockRejectedValue(Object.assign(new Error("duplicate"), { code: 11000 }));
        mockRescueMoneyAggregateSuccess(MOCK_FORMATTED_TOP5);

        const response = await request(app)
          .post(ROUTE.CREATE)
          .set("Content-Type", "application/json")
          .set("Idempotency-Key", "race-key-123")
          .send(MOCK_NEW_TOP_PLAYER)
          .expect(HTTP_STATUS.OK);

        expect(RescueMoney.create).toHaveBeenCalledTimes(1);
        expectResponse.success(response, { topFive: true });
      });

      test("rejects an invalid submission id", async() => {
        const response = await request(app)
          .post(ROUTE.CREATE)
          .set("Content-Type", "application/json")
          .set("Idempotency-Key", "short")
          .send(MOCK_NEW_TOP_PLAYER)
          .expect(HTTP_STATUS.BAD_REQUEST);

        expect(response.body).toEqual({
          status: HTTP_STATUS.BAD_REQUEST,
          message: RESPONSE_MESSAGE.INVALID_SUBMISSION_ID
        });
      });
    });

    describeServerErrorTests(
      {
        route: ROUTE.CREATE,
        requestFn: createRequest.post,
        requestBody: MOCK_NEW_TOP_PLAYER,
        dbErrorCases: [
          {
            name: "RescueMoney.create",
            mockFn: RescueMoney.create as jest.Mock
          }
        ]
      },
      expectResponse
    );
  });
});

describe("Function Cases", () => {
  describe("getTotalPlayers", () => {
    test("should return the total player count", async() => {
      (RescueMoney.aggregate as jest.Mock).mockResolvedValue([{ total: 3 }]);

      const result = await rescueMoneyController.getTotalPlayers();
      expect(result).toBe(3);
    });

    test("should return 500 if RescueMoney.aggregate throws error", async() => {
      (RescueMoney.aggregate as jest.Mock).mockRejectedValue(new Error("DB error"));

      await expect(rescueMoneyController.getTotalPlayers()).rejects.toThrow("DB error");
    });
  });
});
