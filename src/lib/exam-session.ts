export interface ExamSession {
  attemptId: string;
  currentIndex: number;
  answers: Record<number, string>;
  secondsLeft: number;
  focusNotes: number;
  isSubmitted: boolean;
  completionRecorded: boolean;
}

export interface LearnerProgress {
  session: ExamSession | null;
  jarToken: string;
}

export const SESSION_STORAGE_KEY = "thekper-exam-progress-v1";
export const JAR_TOKENS = ["⭐ Stars", "🪨 Pebbles", "🐚 Shells", "🍃 Leaves", "💗 Hearts"];
export const DEFAULT_PROGRESS: LearnerProgress = { session: null, jarToken: "⭐ Stars" };

type ProgressMap = Record<string, LearnerProgress>;

function readAll(): ProgressMap {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as ProgressMap) : {};
  } catch {
    return {};
  }
}

export function loadProgress(profileId: string): LearnerProgress {
  const entry = readAll()[profileId];
  if (!entry) return { ...DEFAULT_PROGRESS };
  return { session: entry.session ?? null, jarToken: typeof entry.jarToken === "string" && entry.jarToken.trim() ? entry.jarToken : DEFAULT_PROGRESS.jarToken };
}

export function saveProgress(profileId: string, progress: LearnerProgress): void {
  try {
    const all = readAll();
    all[profileId] = progress;
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked; the exam keeps working in memory.
  }
}

/** Splits "⭐ Stars" into its icon and label; custom labels use a dot as icon. */
export function tokenParts(token: string): { icon: string; label: string } {
  const preset = JAR_TOKENS.find((item) => item === token);
  if (preset) {
    const [icon = "●", ...rest] = preset.split(" ");
    return { icon, label: rest.join(" ") };
  }
  return { icon: "●", label: token };
}

/** Supportive count: one token per placed block, plus one per matched block after submission. Never negative. */
export function jarTokenCount(answered: number, matched: number, submitted: boolean): number {
  return Math.max(0, answered) + (submitted ? Math.max(0, matched) : 0);
}

const NUMBER_WORDS: Record<string, number> = { one: 1, first: 1, won: 1, two: 2, second: 2, to: 2, too: 2, three: 3, third: 3, four: 4, fourth: 4, for: 4 };

/**
 * Finds the closest option to what the student said. Returns null when nothing matches,
 * so the app never guesses a choice on its own. Matching never favors the correct answer.
 */
export function matchSpokenOption(transcript: string, options: string[]): number | null {
  const said = transcript.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").trim();
  if (!said) return null;
  const numbered = said.match(/\b(?:block|option|number|choice)\s+(\w+)/);
  const token = numbered?.[1] ?? (said.split(/\s+/).length === 1 ? said : undefined);
  if (token) {
    const n = /^\d+$/.test(token) ? Number(token) : NUMBER_WORDS[token];
    if (n && n >= 1 && n <= options.length) return n - 1;
  }
  const words = said.split(/\s+/).filter((word) => word.length > 2);
  let best: number | null = null;
  let bestScore = 0;
  options.forEach((option, index) => {
    const lower = option.toLowerCase();
    let score = lower.includes(said) ? 10 : 0;
    words.forEach((word) => {
      if (lower.includes(word)) score += 2;
    });
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}
