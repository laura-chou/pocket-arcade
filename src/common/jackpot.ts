import { JACKPOT } from "./constants";

const BPS = 1_000_000_000n;
const BPS_PER_UNIT = BPS / 1000n;

export const getNextJackpot = (
  bonus: bigint,
  softLimit: bigint = BigInt(JACKPOT.SOFT_LIMIT)
): bigint => {
  if (bonus >= softLimit) {
    return bonus;
  }

  const baseGrowthBps = BigInt(JACKPOT.GROWTH_BPS) * BPS_PER_UNIT;
  const remaining = softLimit - bonus;
  const growthBps = BPS + ((baseGrowthBps - BPS) * remaining) / softLimit;
  return (bonus * growthBps + BPS / 2n) / BPS;
};
