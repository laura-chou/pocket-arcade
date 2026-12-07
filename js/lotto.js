export const getTickets = (lottoInfo = []) => {
  const tickets = Array.isArray(lottoInfo) ? lottoInfo : [];
  return tickets.filter((lotto) => lotto && lotto.isCatch && !lotto.isChoose);
};

export const getTicketCount = (lottoInfo = []) => getTickets(lottoInfo).length;

export const isJackpotAvailable = (jackpot, min = 1) => {
  const amount = Number(jackpot);
  return Number.isFinite(amount) && amount >= min;
};

export const getJackpotGrowth = (before, after) => {
  if (before == null || after == null) {
    return 0;
  }
  const previous = Number(before);
  const next = Number(after);
  if (!Number.isFinite(previous) || !Number.isFinite(next)) {
    return 0;
  }
  return Math.max(0, next - previous);
};
