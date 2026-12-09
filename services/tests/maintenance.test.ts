import { HTTP_STATUS, RESPONSE_MESSAGE } from "../src/common/constants";
import { MAINTENANCE_RETRY_AFTER_SECONDS } from "../src/common/maintenance";

import { createRequest } from "./fixtures/testUtils";

describe("Maintenance mode", () => {
  afterEach(() => {
    delete process.env.MAINTENANCE;
  });

  test("returns 503 for the health endpoint while maintenance is on", async() => {
    process.env.MAINTENANCE = "true";

    const response = await createRequest.get("/", HTTP_STATUS.SERVER_UNAVAILABLE);

    expect(response.body).toEqual({
      status: HTTP_STATUS.SERVER_UNAVAILABLE,
      message: RESPONSE_MESSAGE.SERVER_UNAVAILABLE
    });
    expect(response.headers["retry-after"]).toBe(String(MAINTENANCE_RETRY_AFTER_SECONDS));
  });

  test("blocks game endpoints, not just the health endpoint", async() => {
    process.env.MAINTENANCE = "1";

    const response = await createRequest.get("/rescue-money", HTTP_STATUS.SERVER_UNAVAILABLE);

    expect(response.body.message).toBe(RESPONSE_MESSAGE.SERVER_UNAVAILABLE);
  });

  test("serves the health endpoint once maintenance is off", async() => {
    process.env.MAINTENANCE = "false";

    const response = await createRequest.get("/", HTTP_STATUS.OK);

    expect(response.body).toEqual({
      status: HTTP_STATUS.OK,
      message: RESPONSE_MESSAGE.SUCCESS
    });
  });
});
