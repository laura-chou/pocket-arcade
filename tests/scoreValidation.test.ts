import { SCORE } from "../src/common/constants";
import { isValidPlayerName, isValidScore, normalizePlayerName } from "../src/common/score";

describe("Score validation", () => {
  test.each([
    "Alice",
    "王小明",
    "O'Connor",
    "A B",
    "player_1",
    "a".repeat(SCORE.PLAYER_MAX_LENGTH)
  ])("accepts player name %s", (name) => {
    expect(isValidPlayerName(name)).toBe(true);
  });

  test.each([
    "",
    " ",
    "a".repeat(SCORE.PLAYER_MAX_LENGTH + 1),
    "<script>",
    "Alice!",
    "Alice\nBob"
  ])("rejects player name %s", (name) => {
    expect(isValidPlayerName(name)).toBe(false);
  });

  test("trims surrounding whitespace", () => {
    expect(normalizePlayerName("  Alice  ")).toBe("Alice");
  });

  test.each([
    "1",
    "1000",
    String(SCORE.MAX)
  ])("accepts score %s", (score) => {
    expect(isValidScore(score)).toBe(true);
  });

  test.each([
    "0",
    "-1",
    "1.5",
    "01",
    "1e3",
    "abc",
    String(SCORE.MAX + 1)
  ])("rejects score %s", (score) => {
    expect(isValidScore(score)).toBe(false);
  });
});
