import { JACKPOT } from "../src/common/constants";
import { getNextJackpot } from "../src/common/jackpot";

describe("getNextJackpot", () => {
  test("grows by 1.5x below the soft limit", () => {
    expect(getNextJackpot(888_888n)).toBe(1_333_332n);
  });

  test("slows down halfway to the soft limit", () => {
    const halfway = BigInt(JACKPOT.SOFT_LIMIT) / 2n;
    expect(getNextJackpot(halfway)).toBe(625_000_000_000n);
  });

  test("slows down near the soft limit", () => {
    const nearLimit = (BigInt(JACKPOT.SOFT_LIMIT) * 9n) / 10n;
    expect(getNextJackpot(nearLimit)).toBe(945_000_000_000n);
  });

  test("does not grow at or above the soft limit", () => {
    const softLimit = BigInt(JACKPOT.SOFT_LIMIT);
    expect(getNextJackpot(softLimit)).toBe(softLimit);
    expect(getNextJackpot(softLimit + 1n)).toBe(softLimit + 1n);
  });
});
