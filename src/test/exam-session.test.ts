import { beforeEach, describe, expect, it } from "vitest";
import { jarTokenCount, loadProgress, matchSpokenOption, saveProgress } from "@/lib/exam-session";
import { QUESTIONS_1_TO_10 } from "@/components/quiz-questions";

const OPTIONS = ["Community Engagement", "Community Power", "Passive Citizenship", "Individualism"];

describe("answer key", () => {
  it("uses the requested answers for items 1, 5 and 10", () => {
    expect(QUESTIONS_1_TO_10[0]?.correctAnswer).toBe("Social Science Perspective");
    expect(QUESTIONS_1_TO_10[4]?.correctAnswer).toBe("Community Power");
    expect(QUESTIONS_1_TO_10[9]?.correctAnswer).toBe("Global Solidarity");
    QUESTIONS_1_TO_10.forEach((q) => expect(q.options).toContain(q.correctAnswer));
  });
});

describe("speech draft matching", () => {
  it("matches a spoken block number", () => expect(matchSpokenOption("block two", OPTIONS)).toBe(1));
  it("matches words from an option", () => expect(matchSpokenOption("passive citizenship", OPTIONS)).toBe(2));
  it("returns no draft when nothing matches instead of guessing", () => expect(matchSpokenOption("banana", OPTIONS)).toBeNull());
});

describe("score jar", () => {
  it("stays empty during the exam even when blocks are placed", () => {
    expect(jarTokenCount(4, false)).toBe(0);
  });

  it("awards exactly one token per verified answer-key match after submitting", () => {
    expect(jarTokenCount(7, true)).toBe(7);
    expect(jarTokenCount(0, true)).toBe(0);
  });
});

describe("device progress", () => {
  beforeEach(() => window.localStorage.clear());
  it("restores placed blocks, item index and jar token after a reload", () => {
    saveProgress("p1", { jarToken: "🐚 Shells", session: { attemptId: "a", currentIndex: 3, answers: { 1: "X" }, secondsLeft: 900, focusNotes: 1, isSubmitted: false, completionRecorded: false } });
    const restored = loadProgress("p1");
    expect(restored.jarToken).toBe("🐚 Shells");
    expect(restored.session?.currentIndex).toBe(3);
    expect(restored.session?.answers[1]).toBe("X");
    expect(loadProgress("other").session).toBeNull();
  });
});
