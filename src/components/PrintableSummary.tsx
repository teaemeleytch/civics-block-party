import { MUSIC_TRACK_LABELS, type ActivityEntry, type LearnerProfile, type QuizAttempt, type UDLPreferences } from "@/lib/learner-profiles";
import { QUESTIONS_1_TO_10 } from "./quiz-questions";

export function ActivityHighlights({ entries }: { entries: ActivityEntry[] }) {
  const highlights = entries.filter((entry) => ["sign-in", "exam-started", "answer-updated", "focus-note", "exam-completed", "progress-reset", "feedback"].includes(entry.type)).slice(-8).reverse();
  return (
    <section className="mt-5 break-inside-avoid">
      <h3 className="text-lg font-bold">Activity log highlights</h3>
      {highlights.length ? <ol className="mt-2 space-y-1 text-xs">{highlights.map((entry) => <li key={entry.id}><strong>{new Date(entry.timestamp).toLocaleString()}:</strong> {entry.detail}</li>)}</ol> : <p className="text-xs">No activity highlights recorded.</p>}
    </section>
  );
}

export function PreferenceSummary({ preferences }: { preferences: UDLPreferences }) {
  return (
    <p className="mt-2 text-xs leading-relaxed"><strong>Assessment choices:</strong> Visuals/Photos {preferences.scenarioVisuals ? "On" : "Off"}; {preferences.minimalistMode ? "Simple & Minimalist" : "Standard"} view; Read Aloud {preferences.readAloudEnabled ? "On" : "Off"}; Speech-to-Text {preferences.speechEnabled ? "On" : "Off"}; Sound Effects {preferences.soundEnabled ? "On" : "Off"}; Music {preferences.musicEnabled ? `On (${MUSIC_TRACK_LABELS[preferences.musicTrack]})` : "Off"}; {preferences.fontMode} font; {preferences.textSize} text{preferences.extraSpacing ? "; extra spacing" : ""}.</p>
  );
}

export function PrintableItemReview({ answers }: { answers: Record<number, string> }) {
  return (
    <div className="mt-4 space-y-3">{QUESTIONS_1_TO_10.map((question) => {
      const chosen = answers[question.qNumber];
      const matched = chosen === question.correctAnswer;
      return <article key={question.qNumber} className="break-inside-avoid border-t border-stone-300 pt-3 text-xs"><h4 className="font-bold">Item {question.qNumber}: {question.situationTitle} — {matched ? "Matched" : chosen ? "Unmatched" : "Unanswered"}</h4><p className="mt-1"><strong>Chosen answer:</strong> {chosen ?? "None"}</p><p className="mt-1"><strong>Answer key:</strong> {question.correctAnswer}</p><p className="mt-1"><strong>Rationale:</strong> {question.rationale}</p></article>;
    })}</div>
  );
}

export function ProfilePrintSummary({ profile }: { profile: LearnerProfile }) {
  const attempt: QuizAttempt | undefined = profile.attempts.at(-1);
  if (!attempt) return null;
  const preferences = attempt.preferences ?? profile.preferences;
  const jarTokens = attempt.jarTokensEarned ?? attempt.score;
  const feedback = profile.feedback.filter((entry) => entry.attemptId === attempt.id);
  return (
    <article className="print-only text-slate-900">
      <p className="text-xs font-bold uppercase tracking-widest">THEKPER Learner Profile / Progress Summary</p>
      <h1 className="mt-2 font-serif text-3xl">{profile.name}</h1>
      <p className="mt-1 text-sm">Assessment completed: {new Date(attempt.completedAt).toLocaleString()}</p>
      <div className="mt-4 border-y border-stone-400 py-3 text-sm"><strong>Verified score:</strong> {attempt.score}/{attempt.total} against the 10-item answer key<br /><strong>Time used:</strong> {Math.floor(attempt.timeUsedSeconds / 60)}m {attempt.timeUsedSeconds % 60}s<br /><strong>Score Jar:</strong> {jarTokens} {attempt.jarToken ?? "⭐ Stars"} earned</div>
      <PreferenceSummary preferences={preferences} />
      <PrintableItemReview answers={attempt.answers} />
      {feedback.length > 0 && <section className="mt-5 break-inside-avoid"><h3 className="text-lg font-bold">Respondent feedback</h3>{feedback.map((entry) => <div key={entry.id} className="mt-2 text-xs"><p>Rating: {entry.rating}/5</p><p>Comments: {entry.comments || "None"}</p><p>Suggestions: {entry.suggestions || "None"}</p></div>)}</section>}
      <ActivityHighlights entries={profile.activity} />
    </article>
  );
}
