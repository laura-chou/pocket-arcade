import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

import { getPlayers, getTopFive } from "../src/controllers/turnChess.controller";
import TurnChess from "../src/models/turnChess.model";

jest.setTimeout(120000);

interface Row {
  player: string;
  score: number;
  spentTime: string;
  character?: number;
}

let mongod: MongoMemoryServer;

const call = async(
  handler: (request: never, response: never) => Promise<void>,
  query: Record<string, string>
): Promise<any> => {
  let body: any;
  const response: any = {
    status() {
      return response;
    },
    json(payload: any) {
      body = payload;
      return response;
    },
    type() {
      return response;
    },
    send(payload: any) {
      body = payload;
      return response;
    }
  };

  await handler({ query } as never, response as never);
  return body?.data;
};

const seed = async(rows: Row[]): Promise<void> => {
  await TurnChess.deleteMany({});
  await TurnChess.insertMany(rows.map(row => ({
    character: row.character ?? 1,
    player: row.player,
    score: row.score,
    spentTime: row.spentTime,
    message: "",
    date: new Date()
  })));
};

const rankOf = (items: any[], player: string): number | undefined => {
  return items.find(item => item.players.some((entry: any) => entry.player === player))?.rank;
};

beforeAll(async() => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("game_api_db_test"));
});

afterAll(async() => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async() => {
  await seed([
    { player: "AAA", score: 3, spentTime: "00:40" },
    { player: "1209", score: 9, spentTime: "01:37" },
    { player: "test2", score: 9, spentTime: "01:37" },
    { player: "1209test", score: 13, spentTime: "01:48" },
    { player: "1209", score: 11, spentTime: "02:57" }
  ]);
});

describe("leaderboard against a real MongoDB", () => {
  test("orders the board by completion time, then by score", async() => {
    const data = await call(getPlayers as never, {});

    expect(data.items.map((item: any) => [item.rank, item.spentTime]))
      .toEqual([[1, "00:40"], [2, "01:37"], [3, "01:48"], [4, "02:57"]]);
  });

  test("groups players that share a score and a time into one row", async() => {
    const data = await call(getPlayers as never, {});

    const shared = data.items.find((item: any) => item.spentTime === "01:37");
    expect(shared.players.map((entry: any) => entry.player).sort())
      .toEqual(["1209", "test2"]);
  });

  test("keeps the rank a searched player has on the whole board", async() => {
    const all = await call(getPlayers as never, {});
    const found = await call(getPlayers as never, { q: "test" });

    expect(found.items).toHaveLength(2);
    expect(rankOf(found.items, "1209test")).toBe(rankOf(all.items, "1209test"));
    expect(rankOf(found.items, "1209test")).toBe(3);
    expect(found.items[0].rank).toBe(2);
  });

  test("shows only the searched names from a shared row", async() => {
    const found = await call(getPlayers as never, { q: "1209test" });

    expect(found.items).toHaveLength(1);
    expect(found.items[0].players.map((entry: any) => entry.player)).toEqual(["1209test"]);
  });

  test("keeps the numbering across pages", async() => {
    const data = await call(getPlayers as never, { page: "2", limit: "2" });

    expect(data.items.map((item: any) => item.rank)).toEqual([3, 4]);
    expect(data.total).toBe(4);
    expect(data.totalPages).toBe(2);
  });

  test("counts only the matches when a search is applied", async() => {
    const data = await call(getPlayers as never, { q: "test" });

    expect(data.total).toBe(2);
    expect(data.totalPages).toBe(1);
  });

  test("gives the top five their ranks", async() => {
    await seed(Array.from({ length: 6 }, (_, index) => ({
      player: `p${index}`,
      score: index,
      spentTime: `0${index}:10`
    })));

    const items = await call(getTopFive as never, {});

    expect(items.map((item: any) => item.rank)).toEqual([1, 2, 3, 4, 5]);
  });
});
