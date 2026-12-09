import { HTTP_STATUS, RESPONSE_MESSAGE } from "../src/common/constants";
import TurnChess from "../src/models/turnChess.model";

import { describeServerErrorTests, describeValidationErrorTests } from "./fixtures/testStructures";
import { createRequest, expectResponse } from "./fixtures/testUtils";
import {
  MOCK_FORMATTED_DATA,
  MOCK_FORMATTED_TOP5,
  MOCK_FORMATTED_TOP5_WITH_NEW_PLAYER,
  MOCK_NEW_EXTRA_PLAYER,
  MOCK_NEW_TOP_PLAYER,
  MOCK_PAGE_TOTAL,
  ROUTE
} from "./fixtures/turnChessTestConfig";

jest.mock("../src/models/turnChess.model.ts", () => ({
  aggregate: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn()
}));

const SUBMISSION_ID = "sub-1234567890";

const mockAggregate = (data: unknown): void => {
  (TurnChess.aggregate as jest.Mock).mockResolvedValue(data);
};

const mockAggregateError = (): void => {
  (TurnChess.aggregate as jest.Mock).mockRejectedValue(new Error("DB error"));
};

const mockFindOne = (value: object | null): void => {
  (TurnChess.findOne as jest.Mock).mockResolvedValue(value);
};

const getLastPipeline = (): string => {
  const calls = (TurnChess.aggregate as jest.Mock).mock.calls;
  return JSON.stringify(calls[calls.length - 1]?.[0] ?? []);
};

describe("Turn Chess API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe(`GET ${ROUTE.BASE}`, () => {
    test("returns the first page together with the totals", async() => {
      mockAggregate([{ items: MOCK_FORMATTED_DATA.slice(0, 10), total: [{ count: MOCK_PAGE_TOTAL }] }]);

      const response = await createRequest.get(ROUTE.BASE, HTTP_STATUS.OK);

      expectResponse.success(response, {
        items: MOCK_FORMATTED_DATA.slice(0, 10),
        page: 1,
        limit: 10,
        total: MOCK_PAGE_TOTAL,
        totalPages: 2
      });
    });

    test("keeps ranking positions across pages", async() => {
      mockAggregate([{ items: MOCK_FORMATTED_DATA.slice(10), total: [{ count: MOCK_PAGE_TOTAL }] }]);

      const response = await createRequest.get(`${ROUTE.BASE}?page=2`, HTTP_STATUS.OK);

      expect(response.body.data.items.map((item: { rank: number }) => item.rank)).toEqual([11, 12]);
      expect(response.body.data.page).toBe(2);
    });

    test("returns an empty page when there are no records", async() => {
      mockAggregate([{ items: [], total: [] }]);

      const response = await createRequest.get(ROUTE.BASE, HTTP_STATUS.OK);

      expectResponse.success(response, {
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      });
    });

    test("numbers the whole board by completion time, then by score", async() => {
      mockAggregate([{ items: [], total: [] }]);

      await createRequest.get(ROUTE.BASE, HTTP_STATUS.OK);

      const pipeline = getLastPipeline();
      expect(pipeline).toContain("\"$group\"");
      expect(pipeline).toContain("\"$documentNumber\"");
      expect(pipeline).toContain("rankKey");
    });

    test("ranks before it narrows the board down to the search term", async() => {
      mockAggregate([{ items: [], total: [] }]);

      await createRequest.get(`${ROUTE.BASE}?q=newPlayer`, HTTP_STATUS.OK);

      const pipeline = getLastPipeline();
      expect(pipeline.indexOf("\"$setWindowFields\""))
        .toBeLessThan(pipeline.indexOf("players.player"));
    });

    test("filters players by the search term", async() => {
      mockAggregate([{ items: [], total: [] }]);

      await createRequest.get(`${ROUTE.BASE}?q=newPlayer`, HTTP_STATUS.OK);

      expect(getLastPipeline()).toContain("newPlayer");
    });

    describe("Query Validation Cases", () => {
      const cases: [string, string][] = [
        ["a non numeric page", `${ROUTE.BASE}?page=abc`],
        ["a zero page", `${ROUTE.BASE}?page=0`],
        ["a limit above the maximum", `${ROUTE.BASE}?limit=101`],
        ["a search term that is too long", `${ROUTE.BASE}?q=${"a".repeat(21)}`]
      ];

      test.each(cases)("should reject %s", async(_, route) => {
        const response = await createRequest.get(route, HTTP_STATUS.BAD_REQUEST);
        expectResponse.badRequest(response, RESPONSE_MESSAGE.INVALID_QUERY);
      });
    });

    describeServerErrorTests(
      {
        route: ROUTE.BASE,
        requestFn: createRequest.get,
        dbErrorCases: [
          {
            name: "TurnChess.aggregate",
            mockFn: TurnChess.aggregate as jest.Mock,
            setupMocks: mockAggregateError
          }
        ]
      },
      expectResponse
    );
  });

  describe(`GET ${ROUTE.TOP5}`, () => {
    test("returns the five highest ranked groups", async() => {
      mockAggregate(MOCK_FORMATTED_TOP5);

      const response = await createRequest.get(ROUTE.TOP5, HTTP_STATUS.OK);

      expectResponse.success(response, MOCK_FORMATTED_TOP5);
    });

    test("returns an empty array when no records found", async() => {
      mockAggregate([]);

      const response = await createRequest.get(ROUTE.TOP5, HTTP_STATUS.OK);

      expectResponse.success(response, []);
    });

    describeServerErrorTests(
      {
        route: ROUTE.TOP5,
        requestFn: createRequest.get,
        dbErrorCases: [
          {
            name: "TurnChess.aggregate",
            mockFn: TurnChess.aggregate as jest.Mock,
            setupMocks: mockAggregateError
          }
        ]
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

    describe("Semantic Validation Cases", () => {
      const cases: [string, Record<string, unknown>, string][] = [
        ["a player name with markup", { player: "<script>alert(1)</script>" }, RESPONSE_MESSAGE.INVALID_PLAYER],
        ["a player name that is too long", { player: "a".repeat(21) }, RESPONSE_MESSAGE.INVALID_PLAYER],
        ["an unknown character", { character: 5 }, RESPONSE_MESSAGE.INVALID_CHARACTER],
        ["a character below the range", { character: 0 }, RESPONSE_MESSAGE.INVALID_CHARACTER],
        ["a negative score", { score: -1 }, RESPONSE_MESSAGE.INVALID_SCORE],
        ["a score above the board limit", { score: 17 }, RESPONSE_MESSAGE.INVALID_SCORE],
        ["a malformed spent time", { spentTime: "1:2" }, RESPONSE_MESSAGE.INVALID_TIME],
        ["an out of range second", { spentTime: "12:60" }, RESPONSE_MESSAGE.INVALID_TIME],
        ["a message that is too long", { message: "a".repeat(61) }, RESPONSE_MESSAGE.INVALID_MESSAGE],
        ["a malformed submission id", { submissionId: "short" }, RESPONSE_MESSAGE.INVALID_SUBMISSION_ID]
      ];

      test.each(cases)(
        "should reject %s",
        async(_, patch, expectedMessage) => {
          const response = await createRequest.post(
            ROUTE.CREATE,
            { ...MOCK_NEW_TOP_PLAYER, ...patch },
            HTTP_STATUS.BAD_REQUEST
          );

          expectResponse.badRequest(response, expectedMessage);
          expect(TurnChess.create).not.toHaveBeenCalled();
        }
      );
    });

    describe("Idempotency Cases", () => {
      test("creates the player once when the submission id is new", async() => {
        (TurnChess.create as jest.Mock).mockResolvedValue(MOCK_NEW_TOP_PLAYER);
        mockFindOne(null);
        mockAggregate(MOCK_FORMATTED_TOP5_WITH_NEW_PLAYER);

        const response = await createRequest.post(
          ROUTE.CREATE,
          { ...MOCK_NEW_TOP_PLAYER, submissionId: SUBMISSION_ID },
          HTTP_STATUS.OK
        );

        expectResponse.success(response, { topFive: true });
        expect(TurnChess.create).toHaveBeenCalledTimes(1);
      });

      test("replays the response without writing again for the same submission id", async() => {
        mockFindOne({
          player: MOCK_NEW_TOP_PLAYER.player,
          score: MOCK_NEW_TOP_PLAYER.score,
          spentTime: MOCK_NEW_TOP_PLAYER.spentTime
        });
        mockAggregate(MOCK_FORMATTED_TOP5_WITH_NEW_PLAYER);

        const response = await createRequest.post(
          ROUTE.CREATE,
          { ...MOCK_NEW_TOP_PLAYER, submissionId: SUBMISSION_ID },
          HTTP_STATUS.OK
        );

        expectResponse.success(response, { topFive: true });
        expect(TurnChess.create).not.toHaveBeenCalled();
      });

      test("conflicts when the submission id is reused with different data", async() => {
        mockFindOne({
          player: MOCK_NEW_TOP_PLAYER.player,
          score: MOCK_NEW_TOP_PLAYER.score - 1,
          spentTime: MOCK_NEW_TOP_PLAYER.spentTime
        });

        const response = await createRequest.post(
          ROUTE.CREATE,
          { ...MOCK_NEW_TOP_PLAYER, submissionId: SUBMISSION_ID },
          HTTP_STATUS.CONFLICT
        );

        expect(response.body).toEqual({
          status: HTTP_STATUS.CONFLICT,
          message: RESPONSE_MESSAGE.IDEMPOTENCY_CONFLICT
        });
        expect(TurnChess.create).not.toHaveBeenCalled();
      });

      test("treats a duplicate key race as a replay", async() => {
        mockFindOne(null);
        mockAggregate(MOCK_FORMATTED_TOP5_WITH_NEW_PLAYER);
        (TurnChess.create as jest.Mock).mockRejectedValue({ code: 11000 });

        const response = await createRequest.post(
          ROUTE.CREATE,
          { ...MOCK_NEW_TOP_PLAYER, submissionId: SUBMISSION_ID },
          HTTP_STATUS.OK
        );

        expectResponse.success(response, { topFive: true });
      });
    });

    describe("Success Cases", () => {
      test("creates a new player and returns success with topFive = true", async() => {
        (TurnChess.create as jest.Mock).mockResolvedValue(MOCK_NEW_TOP_PLAYER);
        mockAggregate(MOCK_FORMATTED_TOP5_WITH_NEW_PLAYER);

        const response = await createRequest.post(ROUTE.CREATE, MOCK_NEW_TOP_PLAYER, HTTP_STATUS.OK);
        expectResponse.success(response, { topFive: true });
      });

      test("creates a new player and returns success with topFive = false", async() => {
        (TurnChess.create as jest.Mock).mockResolvedValue(MOCK_NEW_EXTRA_PLAYER);
        mockAggregate(MOCK_FORMATTED_TOP5);

        const response = await createRequest.post(ROUTE.CREATE, MOCK_NEW_EXTRA_PLAYER, HTTP_STATUS.OK);
        expectResponse.success(response, { topFive: false });
      });
    });

    describeServerErrorTests(
      {
        route: ROUTE.CREATE,
        requestFn: createRequest.post,
        requestBody: MOCK_NEW_TOP_PLAYER,
        dbErrorCases: [
          {
            name: "TurnChess.create",
            mockFn: TurnChess.create as jest.Mock
          },
          {
            name: "TurnChess.aggregate",
            mockFn: TurnChess.aggregate as jest.Mock,
            setupMocks: (): void => {
              (TurnChess.create as jest.Mock).mockResolvedValue(MOCK_NEW_TOP_PLAYER);
              mockAggregateError();
            }
          }
        ]
      },
      expectResponse
    );
  });
});
