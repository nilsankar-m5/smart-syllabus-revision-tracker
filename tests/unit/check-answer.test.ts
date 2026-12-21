import { expect, it } from "vitest";
import { checkAnswer } from "../../src/lib/learning/check-answer";

it("matches normalized text without changing punctuation or accepting related words", () => {
  expect(checkAnswer("  Ｎｅｔ  Income\n", "net income")).toBe("match");
  expect(checkAnswer("C", "C++")).toBe("different");
  expect(checkAnswer("earnings", "net income")).toBe("different");
  expect(checkAnswer("  \n ", "net income")).toBe("empty");
});
