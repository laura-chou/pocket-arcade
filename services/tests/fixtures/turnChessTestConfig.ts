import { IPlayerData, IPlayerFormattedData } from "../../src/controllers/turnChess.controller";

const base = "/turn-chess";

export const ROUTE = {
  BASE: base,
  TOP5: `${base}/top5`,
  CREATE: `${base}/create`
} as const;

const player = (name: string, score: number, character: number, message = `${name} 的留言`): IPlayerData => {
  return { character, player: name, score, message };
};

export const MOCK_FORMATTED_DATA: IPlayerFormattedData[] = [
  { rank: 1, spentTime: "10:00", players: [player("test2", 16, 1), player("test3", 16, 2)] },
  { rank: 2, spentTime: "13:00", players: [player("test6", 16, 3)] },
  { rank: 3, spentTime: "13:00", players: [player("test9", 15, 4)] },
  { rank: 4, spentTime: "20:40", players: [player("test7", 15, 4)] },
  { rank: 5, spentTime: "11:52", players: [player("test5", 14, 3)] },
  { rank: 6, spentTime: "20:21", players: [player("test8", 14, 4)] },
  { rank: 7, spentTime: "15:47", players: [player("newPlayer", 13, 2)] },
  { rank: 8, spentTime: "20:30", players: [player("test11", 12, 1)] },
  { rank: 9, spentTime: "21:33", players: [player("test10", 11, 1)] },
  { rank: 10, spentTime: "21:34", players: [player("test12", 10, 3)] },
  { rank: 11, spentTime: "13:00", players: [player("test1", 9, 1)] },
  { rank: 12, spentTime: "12:00", players: [player("test13", 9, 2)] }
];

export const MOCK_FORMATTED_TOP5: IPlayerFormattedData[] = MOCK_FORMATTED_DATA.slice(0, 5);

export const MOCK_FORMATTED_TOP5_WITH_NEW_PLAYER: IPlayerFormattedData[] = [
  { rank: 1, spentTime: "15:47", players: [player("newPlayer", 13, 2, "New top player!")] },
  ...MOCK_FORMATTED_DATA.slice(0, 4).map((item, index) => ({ ...item, rank: index + 2 }))
];

export const MOCK_PAGE_TOTAL = MOCK_FORMATTED_DATA.length;

export const MOCK_NEW_TOP_PLAYER = {
  character: 2,
  player: "newPlayer",
  score: 13,
  spentTime: "15:47",
  message: "New top player!"
};

export const MOCK_NEW_EXTRA_PLAYER = {
  character: 1,
  player: "newPlayer2",
  score: 3,
  spentTime: "15:48",
  message: ""
};
