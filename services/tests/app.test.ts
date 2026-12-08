import { HTTP_STATUS, RESPONSE_MESSAGE } from "../src/common/constants";

import { createRequest } from "./fixtures/testUtils";

describe("App fallback", () => {
  test("returns a JSON 404 for unknown routes", async() => {
    const response = await createRequest.get("/missing-route", HTTP_STATUS.NOT_FOUND);

    expect(response.body).toEqual({
      status: HTTP_STATUS.NOT_FOUND,
      message: RESPONSE_MESSAGE.NOT_FOUND
    });
  });
});
