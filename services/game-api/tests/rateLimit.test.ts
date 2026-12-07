import { Request } from "express";

import { getRateLimitKey } from "../src/common/rateLimit";

const makeRequest = (
  headers: Record<string, string | string[] | undefined> = {},
  ip?: string
): Request => ({ headers, ip } as unknown as Request);

describe("getRateLimitKey", () => {
  test("prefers the Railway X-Real-IP header", () => {
    expect(getRateLimitKey(makeRequest({ "x-real-ip": "203.0.113.10" }, "10.0.0.1")))
      .toBe("203.0.113.10");
  });

  test("uses the first X-Real-IP value when the header is an array", () => {
    expect(getRateLimitKey(makeRequest({ "x-real-ip": ["203.0.113.11", "10.0.0.1"] })))
      .toBe("203.0.113.11");
  });

  test("falls back to request.ip when X-Real-IP is absent", () => {
    expect(getRateLimitKey(makeRequest({}, "198.51.100.20"))).toBe("198.51.100.20");
  });

  test("falls back to unknown when no address is available", () => {
    expect(getRateLimitKey(makeRequest())).toBe("unknown");
  });
});
