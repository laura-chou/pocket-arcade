import { SCORE } from "../src/common/constants";
import { isValidPlayerName, isValidScore, isValidSubmissionId, normalizePlayerName } from "../src/common/score";

describe("Score validation", () => {
  test.each([
    "Alice",
    "王小明",
    "O'Connor",
    "A B",
    "player_1",
    "Alice!",
    "!!!",
    "🎉",
    "<script>",
    "a".repeat(SCORE.PLAYER_MAX_LENGTH)
  ])("accepts player name %s", (name) => {
    expect(isValidPlayerName(name)).toBe(true);
  });

  test.each([
    "",
    " ",
    "a".repeat(SCORE.PLAYER_MAX_LENGTH + 1),
    "Alice\nBob",
    "Alice\u0000Bob",
    "Alice\u2028Bob",
    "\u200B"
  ])("rejects player name %s", (name) => {
    expect(isValidPlayerName(name)).toBe(false);
  });

  test("trims surrounding whitespace", () => {
    expect(normalizePlayerName("  Alice  ")).toBe("Alice");
  });

  test.each([
    "submission-123",
    "7e3f4a2c-7d1e-4e43-a6e4-2c3f1a2b3c4d",
    "A".repeat(64)
  ])("accepts submission id %s", (id) => {
    expect(isValidSubmissionId(id)).toBe(true);
  });

  test.each([
    "",
    "short",
    "has spaces in it",
    "A".repeat(65),
    "<script>"
  ])("rejects submission id %s", (id) => {
    expect(isValidSubmissionId(id)).toBe(false);
  });

  test.each([
    "1",
    "1000",
    "1000000001",
    "999999999999999999999999999999",
    "1".repeat(1000)
  ])("accepts score %s", (score) => {
    expect(isValidScore(score)).toBe(true);
  });

  test.each([
    "0",
    "-1",
    "1.5",
    "01",
    "1e3",
    "abc"
  ])("rejects score %s", (score) => {
    expect(isValidScore(score)).toBe(false);
  });
});
