import { HTTP_STATUS } from "../src/common/constants";
import Jackpot from "../src/models/jackpot.model";

import { MOCK_BONUS_DATA, ROUTE, TEST_DATA } from "./fixtures/jackpotTestConfig";
import { createRequest, expectResponse } from "./fixtures/testUtils";

jest.mock("../src/models/jackpot.model", () => ({
  findOne: jest.fn()
}));

const mockJackpotFindOneSuccess = (data: object = MOCK_BONUS_DATA): void => {
  (Jackpot.findOne as jest.Mock).mockReturnValue({
    lean: jest.fn().mockResolvedValue(data),
  });
};

const mockJackpotFindOneError = (): void => {
  (Jackpot.findOne as jest.Mock).mockReturnValue({
    lean: jest.fn().mockRejectedValue(new Error("DB Error")),
  });
};

describe("Jackpot API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe(`GET ${ROUTE.BASE}`, () => {
    describe("Success Cases", () => {
      test("should return bonus amount as plain text when bonus data exists", async() => {
        mockJackpotFindOneSuccess();

        const response = await createRequest.get(ROUTE.BASE, HTTP_STATUS.OK, false);
        expectResponse.success(response, TEST_DATA.CURRENT_BONUS.toString());
      });
    });

    describe("Server Error Cases", () => {
      test("should return 500 if Jackpot.findOne throws error", async() => {
        mockJackpotFindOneError();

        const response = await createRequest.get(ROUTE.BASE, HTTP_STATUS.SERVER_ERROR);
        expectResponse.error(response);
      });
    });
  });
});
