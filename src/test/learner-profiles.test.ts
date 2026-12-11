import { describe, expect, it } from "vitest";
import {
  DEFAULT_PREFERENCES,
  createLearnerProfile,
  recordAttempt,
  recordFeedback,
  updateAttemptJar,
  updatePreferences,
  type QuizAttempt,
} from "@/lib/learner-profiles";

const NOW = "2026-12-11T08:00:00.000Z";

function attempt(id = "attempt-1"): QuizAttempt {
  return { id, completedAt: NOW, score: 8, total: 10, answered: 10, timeUsedSeconds: 125, focusNotes: 2, answers: { 1: "Social Science Perspective" }, matchedItems: [1, 2, 3, 4, 5, 6, 7, 8], jarTokensEarned: 8, jarToken: "⭐ Stars", preferences: { ...DEFAULT_PREFERENCES, musicTrack: "calm-piano" } };
}

describe("THEKPER learner records", () => {
  it("starts with the neutral theme, sound effects off, and accessibility tools available", () => {
    expect(DEFAULT_PREFERENCES.theme).toBe("neutral");
    expect(DEFAULT_PREFERENCES.soundEnabled).toBe(false);
    expect(DEFAULT_PREFERENCES.readAloudEnabled).toBe(true);
    expect(DEFAULT_PREFERENCES.speechEnabled).toBe(true);
    expect(DEFAULT_PREFERENCES.scenarioVisuals).toBe(true);
    expect(DEFAULT_PREFERENCES.minimalistMode).toBe(false);
    expect(DEFAULT_PREFERENCES.musicEnabled).toBe(false);
    expect(DEFAULT_PREFERENCES.musicTrack).toBe("soft-ambient");
  });

  it("creates a learner with profile-creation and sign-in activities", () => {
    const profile = createLearnerProfile("  Lani Tortosa  ", "🦉", NOW);
    expect(profile.name).toBe("Lani Tortosa");
    expect(profile.activity.map((entry) => entry.type)).toEqual(["profile-created", "sign-in"]);
  });

  it("saves an attempt with its exact score and adds a chronological completion entry", () => {
    const profile = createLearnerProfile("Lani", "🦉", NOW);
    const saved = recordAttempt(profile, attempt());
    expect(saved.attempts[0]?.score).toBe(8);
    expect(saved.attempts[0]?.focusNotes).toBe(2);
    expect(saved.activity.at(-1)?.type).toBe("exam-completed");
    expect(saved.activity.at(-1)?.detail).toContain("8/10 matched");
    expect(saved.attempts[0]?.matchedItems).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(saved.attempts[0]?.jarTokensEarned).toBe(8);
    expect(saved.attempts[0]?.preferences.musicTrack).toBe("calm-piano");
    expect(saved.attempts[0]?.timeUsedSeconds).toBe(125);
  });

  it("updates the saved reward style without duplicating the completed attempt", () => {
    const profile = recordAttempt(createLearnerProfile("Lani", "🦉", NOW), attempt());
    const updated = updateAttemptJar(profile, "attempt-1", "🍃 Leaves");
    expect(updated.attempts).toHaveLength(1);
    expect(updated.attempts[0]?.jarToken).toBe("🍃 Leaves");
    expect(updated.attempts[0]?.jarTokensEarned).toBe(8);
  });

  it("does not count the same completed attempt twice", () => {
    const profile = createLearnerProfile("Lani", "🦉", NOW);
    const once = recordAttempt(profile, attempt());
    const twice = recordAttempt(once, attempt());
    expect(twice.attempts).toHaveLength(1);
    expect(twice.activity).toHaveLength(once.activity.length);
  });

  it("saves respondent feedback and records it in the activity log", () => {
    const profile = createLearnerProfile("Lani", "🦉", NOW);
    const saved = recordFeedback(profile, { id: "feedback-1", createdAt: NOW, rating: 5, comments: "The explanations helped.", suggestions: "Keep the visual summaries." });
    expect(saved.feedback[0]?.rating).toBe(5);
    expect(saved.feedback[0]?.suggestions).toBe("Keep the visual summaries.");
    expect(saved.activity.at(-1)?.type).toBe("feedback");
  });

  it("records only actual UDL preference changes", () => {
    const profile = createLearnerProfile("Lani", "🦉", NOW);
    const unchanged = updatePreferences(profile, { soundEnabled: false }, NOW);
    expect(unchanged.activity).toHaveLength(profile.activity.length);
    const changed = updatePreferences(profile, { soundEnabled: true, extraSpacing: true }, NOW);
    expect(changed.preferences.soundEnabled).toBe(true);
    expect(changed.preferences.extraSpacing).toBe(true);
    expect(changed.activity.at(-1)?.detail).toBe("Updated soundEnabled, extraSpacing.");
  });
});
