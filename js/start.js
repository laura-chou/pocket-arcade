import { moneyFormat, pathName } from "./common.js";
import { getTicketCount, getTickets } from "./lotto.js";
import { setStoreItem } from "./store.js";

export const getLottoPiece = (lottoInfo) => getTicketCount(lottoInfo);

export const getLottoChance = (lottoInfo) => getTickets(lottoInfo);

export const getJockpotHtml = (bonus) => {
  return `<img style="width:90px" src="${pathName}images/win-money.png" alt="獎金"/>
          <h1 style="margin-bottom:0">恭喜獲得</h1>
          <h2 style="margin-bottom:0;color:red;">$${moneyFormat(bonus)}</h2>`;
};

export const setWalletMoney = (money) => {
  const value = money ?? 0;
  $(".wallet-money").text(`$${moneyFormat(value)}`);
  setStoreItem("wallet", value.toString());
};

export const setLottoPiece = (lotto) => {
  $(".lotto-piece").text(lotto > 0 ? `免費券 x${lotto}` : "");
};

export const numberFormat = (number) => {
  const value = new BigNumber(number ?? 0);
  if (!value.isFinite()) {
    return 0n;
  }
  return BigInt(value.toFixed(0));
};
