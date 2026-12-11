export type ThemeMode = "neutral" | "arcade" | "calm" | "light";
export type FontMode = "sans" | "dyslexia" | "serif";
export type TextSizeMode = "normal" | "large" | "xlarge";
export type MusicTrack = "soft-ambient" | "calm-piano" | "gentle-focus";

export const MUSIC_TRACK_LABELS: Record<MusicTrack, string> = {
  "soft-ambient": "Soft Ambient",
  "calm-piano": "Calm Piano",
  "gentle-focus": "Gentle Focus",
};

export interface UDLPreferences {
  theme: ThemeMode;
  fontMode: FontMode;
  textSize: TextSizeMode;
  extraSpacing: boolean;
  soundEnabled: boolean;
  scenarioVisuals: boolean;
  minimalistMode: boolean;
  readAloudEnabled: boolean;
  speechEnabled: boolean;
  musicEnabled: boolean;
  musicTrack: MusicTrack;
}

export type ActivityType =
  | "profile-created"
  | "sign-in"
  | "avatar-updated"
  | "preferences-updated"
  | "exam-started"
  | "answer-updated"
  | "focus-note"
  | "exam-completed"
  | "jar-updated"
  | "progress-reset"
  | "feedback";

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  timestamp: string;
  detail: string;
}

export interface QuizAttempt {
  id: string;
  completedAt: string;
  score: number;
  total: number;
  answered: number;
  timeUsedSeconds: number;
  focusNotes: number;
  answers: Record<number, string>;
  matchedItems: number[];
  jarTokensEarned: number;
  jarToken: string;
  preferences: UDLPreferences;
}

export interface FeedbackEntry {
  id: string;
  attemptId?: string;
  createdAt: string;
  rating: number;
  comments: string;
  suggestions: string;
}

export interface LearnerProfile {
  id: string;
  name: string;
  avatar: string;
  createdAt: string;
  preferences: UDLPreferences;
  attempts: QuizAttempt[];
  feedback: FeedbackEntry[];
  activity: ActivityEntry[];
}

interface ProfileStore {
  profiles: LearnerProfile[];
  activeProfileId: string | null;
}

export const PROFILE_STORAGE_KEY = "thekper-learner-profiles-v1";

export const DEFAULT_PREFERENCES: UDLPreferences = {
  theme: "neutral",
  fontMode: "sans",
  textSize: "normal",
  extraSpacing: false,
  soundEnabled: false,
  scenarioVisuals: true,
  minimalistMode: false,
  readAloudEnabled: true,
  speechEnabled: true,
  musicEnabled: false,
  musicTrack: "soft-ambient",
};

export const AVATAR_PRESETS = ["🦉", "🐢", "🦊", "🐼", "🦁", "🐳", "🌱", "⭐"];

function activity(type: ActivityType, detail: string, timestamp: string): ActivityEntry {
  return { id: crypto.randomUUID(), type, detail, timestamp };
}

export function createLearnerProfile(name: string, avatar: string, timestamp = new Date().toISOString()): LearnerProfile {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    avatar,
    createdAt: timestamp,
    preferences: { ...DEFAULT_PREFERENCES },
    attempts: [],
    feedback: [],
    activity: [
      activity("profile-created", "Learner Profile created on this device.", timestamp),
      activity("sign-in", "Signed in to this device.", timestamp),
    ],
  };
}

export function addActivity(profile: LearnerProfile, type: ActivityType, detail: string, timestamp = new Date().toISOString()): LearnerProfile {
  return { ...profile, activity: [...profile.activity, activity(type, detail, timestamp)] };
}

export function updatePreferences(profile: LearnerProfile, patch: Partial<UDLPreferences>, timestamp = new Date().toISOString()): LearnerProfile {
  const changed = (Object.keys(patch) as (keyof UDLPreferences)[]).filter((key) => profile.preferences[key] !== patch[key]);
  if (!changed.length) return profile;
  const next = { ...profile, preferences: { ...profile.preferences, ...patch } };
  return addActivity(next, "preferences-updated", `Updated ${changed.join(", ")}.`, timestamp);
}

export function recordAttempt(profile: LearnerProfile, attempt: QuizAttempt): LearnerProfile {
  if (profile.attempts.some((item) => item.id === attempt.id)) return profile;
  const next = { ...profile, attempts: [...profile.attempts, attempt] };
  return addActivity(next, "exam-completed", `Completed the quiz: ${attempt.score}/${attempt.total} matched, ${attempt.answered}/${attempt.total} answered, ${attempt.jarTokensEarned} jar tokens earned.`, attempt.completedAt);
}

export function updateAttemptJar(profile: LearnerProfile, attemptId: string, jarToken: string): LearnerProfile {
  return { ...profile, attempts: profile.attempts.map((attempt) => attempt.id === attemptId ? { ...attempt, jarToken } : attempt) };
}

export function recordFeedback(profile: LearnerProfile, feedback: FeedbackEntry): LearnerProfile {
  if (profile.feedback.some((item) => item.id === feedback.id)) return profile;
  const next = { ...profile, feedback: [...profile.feedback, feedback] };
  return addActivity(next, "feedback", "Shared respondent feedback and suggestions for the assessment.", feedback.createdAt);
}

export function loadProfileStore(): ProfileStore {
  if (typeof window === "undefined") return { profiles: [], activeProfileId: null };
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { profiles: [], activeProfileId: null };
    const parsed = JSON.parse(raw) as Partial<ProfileStore>;
    if (!Array.isArray(parsed.profiles)) return { profiles: [], activeProfileId: null };
    const profiles = parsed.profiles
      .filter((profile): profile is LearnerProfile => Boolean(profile && typeof profile.id === "string" && typeof profile.name === "string"))
      .map((profile) => ({
        ...profile,
        preferences: { ...DEFAULT_PREFERENCES, ...profile.preferences },
        attempts: Array.isArray(profile.attempts) ? profile.attempts : [],
        feedback: Array.isArray(profile.feedback) ? profile.feedback : [],
        activity: Array.isArray(profile.activity) ? profile.activity : [],
      }));
    const activeProfileId = profiles.some((profile) => profile.id === parsed.activeProfileId) ? (parsed.activeProfileId ?? null) : null;
    return { profiles, activeProfileId };
  } catch {
    return { profiles: [], activeProfileId: null };
  }
}

export function saveProfileStore(store: ProfileStore): boolean {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
