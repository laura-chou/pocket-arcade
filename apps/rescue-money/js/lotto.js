import { parseMoney } from "./utils.js";

export const getTickets = (lottoInfo = []) => {
  const tickets = Array.isArray(lottoInfo) ? lottoInfo : [];
  return tickets.filter((lotto) => lotto && lotto.isCatch && !lotto.isChoose);
};

export const getTicketCount = (lottoInfo = []) => getTickets(lottoInfo).length;

export const isJackpotAvailable = (jackpot, min = 1) => {
  const amount = parseMoney(jackpot);
  return amount !== null && amount >= BigInt(min);
};

export const getJackpotGrowth = (before, after) => {
  const previous = parseMoney(before);
  const next = parseMoney(after);
  if (previous === null || next === null || next <= previous) {
    return 0n;
  }
  return next - previous;
};
