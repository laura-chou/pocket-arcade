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
  $(".wallet-money").text(`$${moneyFormat(money)}`);
  setStoreItem("wallet", money);
};

export const setLottoPiece = (lotto) => {
  $(".lotto-piece").text(lotto > 0 ? `免費券 x${lotto}` : "");
};

export const setJackpotMoney = (amount) => {
  const value = Number(amount);
  $(".jackpot-money").text(
    Number.isFinite(value) && value > 0 ? `獎金池 $${moneyFormat(value)}` : ""
  );
};

export const numberFormat = (number) => {
  const num = new BigNumber(number.toString()).toFixed(0);
  return BigInt(num);
};
