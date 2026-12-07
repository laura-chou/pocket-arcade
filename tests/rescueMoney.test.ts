import { HTTP_STATUS, RESPONSE_MESSAGE, SCORE } from "../src/common/constants";
import * as rescueMoneyController from "../src/controllers/rescueMoney.controller";
import RescueMoney from "../src/models/rescueMoney.model";

import { MOCK_FORMATTED_DATA, MOCK_FORMATTED_TOP5, MOCK_NEW_EXTRA_PLAYER, MOCK_NEW_TOP_PLAYER, ROUTE } from "./fixtures/rescueMoneyTestConfig";
import { describeServerErrorTests, describeValidationErrorTests } from "./fixtures/testStructures";
import { createRequest, expectResponse, RouteTestCase } from "./fixtures/testUtils";

jest.mock("../src/models/rescueMoney.model", () => ({
  aggregate: jest.fn(),
  create: jest.fn()
}));

const mockRescueMoneyCreate = (data: object = MOCK_NEW_TOP_PLAYER): void => {
  (RescueMoney.create as jest.Mock).mockResolvedValue(data);
};

const mockRescueMoneyAggregateSuccess = (data: object[] = MOCK_FORMATTED_DATA): void => {
  (RescueMoney.aggregate as jest.Mock).mockResolvedValue(data);
};

const mockRescueMoneyAggregateError = (): void => {
  (RescueMoney.aggregate as jest.Mock).mockRejectedValue(new Error("DB error"));
};

const getRouteTestCases: RouteTestCase[] = [
  {
    route: ROUTE.BASE,
    formattedData: MOCK_FORMATTED_DATA,
  },
  {
    route: ROUTE.TOP5,
    formattedData: MOCK_FORMATTED_TOP5,
  },
];

describe("Rescue Money API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  getRouteTestCases.forEach(({ route, formattedData }) => {
    describe(`GET ${route}`, () => {
      describe("Success Cases", () => {
        test("should return formatted data when records exist", async() => {
          mockRescueMoneyAggregateSuccess(formattedData);

          const response = await createRequest.get(route, HTTP_STATUS.OK);
          expectResponse.success(response, formattedData);
        });

        test("should return empty array when no records found", async() => {
          mockRescueMoneyAggregateSuccess([]);

          const response = await createRequest.get(route, HTTP_STATUS.OK);
          expectResponse.success(response, []);
        });

        test("should ignore overflowed and out-of-range scores in the pipeline", async() => {
          mockRescueMoneyAggregateSuccess([]);

          await createRequest.get(route, HTTP_STATUS.OK);

          const pipeline = (RescueMoney.aggregate as jest.Mock).mock.calls[0][0];
          expect(pipeline).toContainEqual({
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
          });
          expect(pipeline).toContainEqual({
            $match: {
              moneyValue: { $gte: SCORE.MIN, $lte: SCORE.MAX }
            }
          });
        });
      });

      describeServerErrorTests(
        {
          route,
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
        ["invalid player characters", { player: "<script>", money: "1000" }, RESPONSE_MESSAGE.INVALID_PLAYER],
        ["player too long", { player: "a".repeat(SCORE.PLAYER_MAX_LENGTH + 1), money: "1000" }, RESPONSE_MESSAGE.INVALID_PLAYER],
        ["score is zero", { player: "Alice", money: "0" }, RESPONSE_MESSAGE.INVALID_SCORE],
        ["score is negative", { player: "Alice", money: "-1" }, RESPONSE_MESSAGE.INVALID_SCORE],
        ["score is decimal", { player: "Alice", money: "1.5" }, RESPONSE_MESSAGE.INVALID_SCORE],
        ["score has leading zeros", { player: "Alice", money: "00100" }, RESPONSE_MESSAGE.INVALID_SCORE],
        ["score is too large", { player: "Alice", money: String(SCORE.MAX + 1) }, RESPONSE_MESSAGE.INVALID_SCORE]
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
          },
          {
            name: "RescueMoney.aggregate",
            mockFn: RescueMoney.aggregate as jest.Mock,
            setupMocks: (): void => {
              mockRescueMoneyCreate([]);
              mockRescueMoneyAggregateError();
            }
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
